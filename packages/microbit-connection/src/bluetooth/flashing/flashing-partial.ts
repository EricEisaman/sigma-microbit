import MemoryMap from "nrf-intel-hex";
import {
  BluetoothDeviceWrapper,
  isCharacteristicNotFoundError,
} from "../device-wrapper.js";
import {
  MicroBitMode,
  PacketState,
  PartialFlashingService,
  RegionId,
} from "../services/partial-flashing-service.js";
import { findMakeCodeRegionInMemoryMap } from "./flashing-makecode.js";
import {
  findMicroPythonLayout,
  MicroPythonLayout,
} from "./flashing-micropython.js";
import { DisconnectError } from "../../async-util.js";
import {
  BoardVersion,
  DeviceError,
  ProgressCallback,
  ProgressStage,
} from "../../device.js";

const FLASH_PAGE_SIZE: Record<BoardVersion, number> = {
  V1: 0x400,
  V2: 0x1000,
};

export enum PartialFlashResult {
  Success = "Success",
  AlreadyUpToDate = "AlreadyUpToDate",
  AttemptFullFlash = "AttemptFullFlash",
}

const partialFlash = async (
  connection: BluetoothDeviceWrapper,
  boardVersion: BoardVersion,
  memoryMap: MemoryMap,
  progress: ProgressCallback,
): Promise<PartialFlashResult> => {
  const microPythonLayout =
    boardVersion === "V2" ? findMicroPythonLayout(memoryMap) : null;
  const pf = new PartialFlashingService(connection);
  let result;

  try {
    // For iOS, starting notifications can throw error if user does not choose
    // "Pair" in the pairing dialog. We cannot rely on connect to catch this
    // because user can forget micro:bit before cancelling the pairing dialog.
    await pf.startNotifications();

    result = await connection.raceDisconnectAndTimeout(
      partialFlashInternal(
        connection,
        pf,
        boardVersion,
        memoryMap,
        microPythonLayout,
        progress,
      ),
      // The MicroPython filesystem region is larger than a MakeCode
      // program region, so allow more time on slow links.
      {
        timeout: microPythonLayout ? 120_000 : 30_000,
        actionName: "partial flash",
      },
    );
  } catch (e) {
    if (isCharacteristicNotFoundError(e)) {
      if (microPythonLayout) {
        // Full flashing MicroPython over Bluetooth is not available
        // on the web. The partial flashing service is exposed in
        // pairing mode, so ask for that instead of failing obscurely.
        throw new DeviceError({
          code: "connection-error",
          message:
            "Partial flashing service not found. Put the micro:bit in " +
            "Bluetooth pairing mode (hold A and B, press reset), " +
            "reconnect, then Send again.",
          cause: e,
        });
      }
      connection.log(
        "Partial flashing service not found, attempting full flash",
      );
      return PartialFlashResult.AttemptFullFlash;
    }
    connection.error("Partial flash failed", e);
    if (
      // Error thrown in iOS only for when user cancels the pairing dialog.
      e instanceof Error &&
      e.message === "Encryption is insufficient."
    ) {
      connection.setBonded(false);
    }
    if (e instanceof DeviceError) {
      throw e;
    }
    throw new DeviceError({
      code: "connection-error",
      message: e instanceof Error ? e.message : String(e),
      cause: e,
    });
  }

  try {
    await pf.stopNotifications();
  } catch (e) {
    // V1 disconnects quickly after a partial flash.
    if (!(e instanceof DisconnectError)) {
      connection.error("Error stopping notifications", e);
    }
  }

  return result;
};

const partialFlashInternal = async (
  connection: BluetoothDeviceWrapper,
  pf: PartialFlashingService,
  boardVersion: BoardVersion,
  memoryMap: MemoryMap,
  microPythonLayout: MicroPythonLayout | null,
  progress: ProgressCallback,
): Promise<PartialFlashResult> => {
  connection.log("Partial flash");
  progress(ProgressStage.PartialFlashing);
  if (microPythonLayout) {
    return microPythonPartialFlash(
      connection,
      pf,
      memoryMap,
      microPythonLayout,
      progress,
    );
  }
  const deviceCodeRegion = await pf.getRegionInfo(RegionId.MakeCode);
  if (deviceCodeRegion === null) {
    connection.log("Could not read code region");
    return PartialFlashResult.AttemptFullFlash;
  }

  const deviceDalRegion = await pf.getRegionInfo(RegionId.Dal);
  if (deviceDalRegion === null) {
    connection.log("Could not read DAL region");
    return PartialFlashResult.AttemptFullFlash;
  }

  if (/^0+$/.test(deviceDalRegion.hash) || /^0+$/.test(deviceCodeRegion.hash)) {
    connection.log("Device reported zero hash, skipping partial flash");
    return PartialFlashResult.AttemptFullFlash;
  }

  progress(ProgressStage.PartialFlashing);

  const fileCodeRegion = findMakeCodeRegionInMemoryMap(
    memoryMap,
    deviceCodeRegion,
  );
  if (fileCodeRegion === null) {
    connection.log("No partial flash data");
    return PartialFlashResult.AttemptFullFlash;
  }

  if (fileCodeRegion.hash !== deviceDalRegion.hash) {
    connection.log(
      `DAL hash comparison failed. Hex: ${fileCodeRegion.hash} vs device: ${deviceDalRegion.hash}`,
    );
    return PartialFlashResult.AttemptFullFlash;
  }
  if (deviceCodeRegion.start !== fileCodeRegion.start) {
    connection.log("Code start address doesn't match");
    return PartialFlashResult.AttemptFullFlash;
  }

  if (fileCodeRegion.appHash === deviceCodeRegion.hash) {
    connection.log("Application hash matches, already up to date");
    await pf.resetToMode(MicroBitMode.Application);
    return PartialFlashResult.AlreadyUpToDate;
  }

  await writeRegion(
    connection,
    pf,
    memoryMap,
    fileCodeRegion.start,
    fileCodeRegion.end,
    FLASH_PAGE_SIZE[boardVersion],
    progress,
  );
  await pf.writeEndOfFlashPacket();
  progress(ProgressStage.PartialFlashing, 1);
  return PartialFlashResult.Success;
};

const firmwareMismatch = (message: string): DeviceError =>
  new DeviceError({ code: "firmware-mismatch", message });

/**
 * Partial flash a MicroPython hex file. Only the filesystem region is
 * written, and only when the runtime already on the device matches the
 * runtime in the hex file exactly. Anything else needs a full flash
 * over USB first, because full flashing over Bluetooth is not
 * available on the web.
 */
const microPythonPartialFlash = async (
  connection: BluetoothDeviceWrapper,
  pf: PartialFlashingService,
  memoryMap: MemoryMap,
  layout: MicroPythonLayout,
  progress: ProgressCallback,
): Promise<PartialFlashResult> => {
  connection.log("MicroPython partial flash");
  const deviceRuntimeRegion = await pf.getRegionInfo(RegionId.Dal);
  const deviceFilesystemRegion = await pf.getRegionInfo(RegionId.MakeCode);
  if (deviceRuntimeRegion === null || deviceFilesystemRegion === null) {
    throw firmwareMismatch(
      "Could not read the micro:bit flash regions. " +
        "Send over USB once, then Bluetooth Send can update main.py.",
    );
  }
  if (!layout.runtime.hash || /^0+$/.test(layout.runtime.hash)) {
    throw firmwareMismatch(
      "The hex file does not identify its MicroPython runtime, so " +
        "Bluetooth Send cannot verify the device. Send over USB instead.",
    );
  }
  if (/^0+$/.test(deviceRuntimeRegion.hash)) {
    throw firmwareMismatch(
      "The micro:bit does not report a MicroPython runtime hash. " +
        "Send over USB once, then Bluetooth Send can update main.py.",
    );
  }
  if (deviceRuntimeRegion.hash !== layout.runtime.hash) {
    connection.log(
      `MicroPython runtime hash comparison failed. Hex: ${layout.runtime.hash} vs device: ${deviceRuntimeRegion.hash}`,
    );
    throw firmwareMismatch(
      "The MicroPython runtime on the micro:bit does not match this " +
        "studio. Send over USB once to update it, then Bluetooth Send " +
        "can update main.py.",
    );
  }
  if (
    deviceRuntimeRegion.start !== layout.runtime.start ||
    deviceRuntimeRegion.end !== layout.runtime.end ||
    deviceFilesystemRegion.start !== layout.filesystem.start ||
    deviceFilesystemRegion.end !== layout.filesystem.end
  ) {
    throw firmwareMismatch(
      "The micro:bit flash layout does not match this studio. " +
        "Send over USB once, then Bluetooth Send can update main.py.",
    );
  }

  await writeRegion(
    connection,
    pf,
    memoryMap,
    layout.filesystem.start,
    layout.filesystem.end,
    layout.pageSize,
    progress,
  );
  await pf.writeEndOfFlashPacket();
  progress(ProgressStage.PartialFlashing, 1);
  return PartialFlashResult.Success;
};

// The device-side partial flash service erases each flash page when it
// receives a write at a page-aligned address. After erase, every byte
// in the page is 0xFF, so writing 0xFF within an already-erased page
// is redundant. We skip interior 0xFF blocks but always send at page
// boundaries to trigger the erase.
//
// See the page-erase logic:
//   V1: https://github.com/lancaster-university/microbit-dal/blob/master/source/bluetooth/MicroBitPartialFlashingService.cpp
//   V2: https://github.com/lancaster-university/codal-microbit-v2/blob/master/source/bluetooth/MicroBitPartialFlashingService.cpp
const writeRegion = async (
  connection: BluetoothDeviceWrapper,
  pf: PartialFlashingService,
  memoryMap: MemoryMap,
  start: number,
  end: number,
  flashPageSize: number,
  progress: ProgressCallback,
): Promise<void> => {
  let nextPacketNumber = 0;
  outer: for (let offset = start; offset < end; ) {
    // Skip 64-byte blocks that are entirely 0xFF, unless at a page boundary.
    // At page boundaries we must always send data so the device erases the
    // page (setting all bytes to 0xFF). Interior 0xFF blocks can be skipped
    // because the page has already been erased by the boundary write.
    if (offset % flashPageSize !== 0) {
      if (memoryMap.slicePad(offset, 64).every((b) => b === 0xff)) {
        offset += 64;
        continue;
      }
    }

    const batchStartAddress = offset;

    for (let packetInBatch = 0; packetInBatch < 4; ++packetInBatch) {
      const packetNumber = nextPacketNumber++;
      const packetDataOffset = offset + packetInBatch * 16;

      if (packetInBatch < 3) {
        await pf.writeFlash(
          memoryMap,
          batchStartAddress,
          packetDataOffset,
          packetNumber,
          packetInBatch,
        );
      } else {
        const result = await pf.writeFlashForNotification(
          memoryMap,
          batchStartAddress,
          packetDataOffset,
          packetNumber,
          packetInBatch,
        );
        if (result === PacketState.Retransmit) {
          // Retry the whole 64 bytes.
          connection.log(`Retransmit requested at offset ${offset}`);
          continue outer;
        } else {
          progress(
            ProgressStage.PartialFlashing,
            (offset - start) / (end - start),
          );
        }
      }
    }
    offset += 64;
  }
};

export default partialFlash;
