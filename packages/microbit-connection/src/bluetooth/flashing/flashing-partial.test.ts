import { beforeEach, describe, expect, it, vi } from "vitest";
import { BleClient } from "@capacitor-community/bluetooth-le";
import MemoryMap from "nrf-intel-hex";
import partialFlash, { PartialFlashResult } from "./flashing-partial.js";
import type { BluetoothDeviceWrapper } from "../device-wrapper.js";
import { DeviceError, ProgressStage } from "../../device.js";

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => false,
    getPlatform: () => "web",
  },
}));

vi.mock("@capacitor-community/bluetooth-le", () => ({
  BleClient: {
    initialize: vi.fn(),
    isEnabled: vi.fn(),
    requestDevice: vi.fn(),
    connect: vi.fn(),
    disconnect: vi.fn(),
    getServices: vi.fn(),
    startNotifications: vi.fn(),
    stopNotifications: vi.fn(),
    read: vi.fn(),
    write: vi.fn(),
    writeWithoutResponse: vi.fn(),
    isBonded: vi.fn(),
    createBond: vi.fn(),
  },
  numbersToDataView: (numbers: number[]) =>
    new DataView(new Uint8Array(numbers).buffer),
}));

const RUNTIME_HASH = "E627040600000000";
const ZERO_HASH = "0000000000000000";
const FS_START = 0x6d000;
const FS_END = 0x73000;

const packets: Uint8Array[] = [];
const copyPacket = (value: DataView): Uint8Array =>
  new Uint8Array(
    value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength),
  );

const buildMicroPythonMap = (filesystemData: Uint8Array): MemoryMap => {
  const versionString =
    "micro:bit v2.1.2+0697c6d on 2023-10-30; MicroPython v1.18 on 2023-10-30";
  const table = new Uint8Array(3 * 16 + 16);
  const view = new DataView(table.buffer);
  const row = (
    index: number,
    id: number,
    hashType: number,
    startPage: number,
    length: number,
    hashWord: number,
  ) => {
    const offset = index * 16;
    view.setUint8(offset, id);
    view.setUint8(offset + 1, hashType);
    view.setUint16(offset + 2, startPage, true);
    view.setUint32(offset + 4, length, true);
    view.setUint32(offset + 8, hashWord, true);
  };
  row(0, 1, 0, 0x01, 0x1b000, 0);
  row(1, 2, 2, 0x1c, 0x4ba4c, 0x5db20);
  row(2, 3, 0, 0x6d, 0x6000, 0);
  view.setUint32(48, 0x597f30fe, true);
  view.setUint16(52, 1, true);
  view.setUint16(54, 48, true);
  view.setUint16(56, 3, true);
  view.setUint16(58, 12, true);
  view.setUint32(60, 0xc1b1d79d, true);
  return new MemoryMap([
    [0x5db20, new Uint8Array(new TextEncoder().encode(versionString + "\0"))],
    [0x67fc0, table],
    [FS_START, filesystemData],
  ]);
};

const encodeRegion = (
  region: number,
  start: number,
  end: number,
  hash: string,
): Uint8Array => {
  const bytes = new Uint8Array(18);
  const view = new DataView(bytes.buffer);
  view.setUint8(0, 0);
  view.setUint8(1, region);
  view.setUint32(2, start, false);
  view.setUint32(6, end, false);
  for (let i = 0; i < 8; ++i) {
    bytes[10 + i] = parseInt(hash.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
};

class FakeConnection {
  bleDevice = { deviceId: "device-1" };
  log = vi.fn();
  error = vi.fn();
  setBonded = vi.fn();
  startInternalNotifications = vi.fn(() => Promise.resolve());
  stopInternalNotifications = vi.fn(() => Promise.resolve());
  raceDisconnectAndTimeout = vi.fn(
    <T>(promise: Promise<T>): Promise<T> => promise,
  );
  regions = new Map<number, Uint8Array>([
    [1, encodeRegion(1, 0x1c000, 0x67a4c, RUNTIME_HASH)],
    [2, encodeRegion(2, FS_START, FS_END, ZERO_HASH)],
  ]);
  flashStates: number[] = [];

  writeForNotification = vi.fn(
    (
      _service: string,
      _characteristic: string,
      value: DataView,
    ): Promise<Uint8Array> => {
      packets.push(copyPacket(value));
      const command = value.getUint8(0);
      if (command === 0) {
        return Promise.resolve(this.regions.get(value.getUint8(1))!);
      }
      return Promise.resolve(
        new Uint8Array([1, this.flashStates.shift() ?? 0xff]),
      );
    },
  );

  asWrapper(): BluetoothDeviceWrapper {
    return this as unknown as BluetoothDeviceWrapper;
  }
}

const flashPackets = () => packets.filter((p) => p[0] === 0x01);
const endPackets = () => packets.filter((p) => p[0] === 0x02);

describe("MicroPython partial flashing", () => {
  beforeEach(() => {
    packets.length = 0;
    vi.mocked(BleClient.writeWithoutResponse).mockImplementation(
      (_id, _service, _characteristic, value) => {
        packets.push(copyPacket(value));
        return Promise.resolve();
      },
    );
  });

  it("writes only the filesystem region and skips erased blocks", async () => {
    const filesystem = new Uint8Array(128);
    for (let i = 0; i < filesystem.length; ++i) {
      filesystem[i] = i % 251;
    }
    const connection = new FakeConnection();
    const progress = vi.fn();

    const result = await partialFlash(
      connection.asWrapper(),
      "V2",
      buildMicroPythonMap(filesystem),
      progress,
    );

    expect(result).toBe(PartialFlashResult.Success);
    // Two data batches, then one erase-trigger batch at each remaining
    // page boundary. Interior 0xFF blocks are skipped.
    expect(flashPackets()).toHaveLength(7 * 4);
    expect(endPackets()).toEqual([Uint8Array.of(0x02)]);
    expect(packets[packets.length - 1]).toEqual(Uint8Array.of(0x02));

    const [first, second] = flashPackets();
    expect(Array.from(first.subarray(0, 4))).toEqual([0x01, 0xd0, 0x00, 0]);
    expect(Array.from(first.subarray(4))).toEqual(
      Array.from(filesystem.subarray(0, 16)),
    );
    expect(Array.from(second.subarray(0, 4))).toEqual([0x01, 0x00, 0x06, 1]);
    expect(Array.from(second.subarray(4))).toEqual(
      Array.from(filesystem.subarray(16, 32)),
    );

    // Third batch is the 0x6e000 page boundary, all 0xFF to erase.
    const boundary = flashPackets()[8];
    expect(Array.from(boundary.subarray(0, 4))).toEqual([0x01, 0xe0, 0x00, 8]);
    expect(boundary.subarray(4).every((b) => b === 0xff)).toBe(true);

    const progressValues = progress.mock.calls
      .filter((call) => call[1] !== undefined)
      .map((call) => call[1] as number);
    expect(progress).toHaveBeenCalledWith(ProgressStage.PartialFlashing);
    expect(progressValues[progressValues.length - 1]).toBe(1);
    expect(progressValues).toEqual([...progressValues].sort((a, b) => a - b));
  });

  it("retransmits a batch when the device asks", async () => {
    const filesystem = new Uint8Array(64).fill(0x42);
    const connection = new FakeConnection();
    connection.flashStates.push(0xaa);

    const result = await partialFlash(
      connection.asWrapper(),
      "V2",
      buildMicroPythonMap(filesystem),
      vi.fn(),
    );

    expect(result).toBe(PartialFlashResult.Success);
    // First batch twice, then five page-boundary batches.
    expect(flashPackets()).toHaveLength(7 * 4);
    const firstAttempt = flashPackets().slice(0, 4);
    const secondAttempt = flashPackets().slice(4, 8);
    for (let i = 0; i < 4; ++i) {
      expect(Array.from(secondAttempt[i].subarray(4))).toEqual(
        Array.from(firstAttempt[i].subarray(4)),
      );
      expect(secondAttempt[i][3]).toBe(firstAttempt[i][3] + 4);
    }
  });

  it("refuses a mismatched runtime without writing flash", async () => {
    const connection = new FakeConnection();
    connection.regions.set(
      1,
      encodeRegion(1, 0x1c000, 0x67a4c, "AAAAAAAAAAAAAAAA"),
    );

    const error = await partialFlash(
      connection.asWrapper(),
      "V2",
      buildMicroPythonMap(new Uint8Array(64)),
      vi.fn(),
    ).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(DeviceError);
    expect((error as DeviceError).code).toBe("firmware-mismatch");
    expect(flashPackets()).toHaveLength(0);
    expect(endPackets()).toHaveLength(0);
  });

  it("refuses a zero runtime hash and a mismatched filesystem region", async () => {
    const zeroHash = new FakeConnection();
    zeroHash.regions.set(1, encodeRegion(1, 0x1c000, 0x67a4c, ZERO_HASH));
    await expect(
      partialFlash(
        zeroHash.asWrapper(),
        "V2",
        buildMicroPythonMap(new Uint8Array(64)),
        vi.fn(),
      ),
    ).rejects.toMatchObject({ code: "firmware-mismatch" });

    const wrongFilesystem = new FakeConnection();
    wrongFilesystem.regions.set(
      2,
      encodeRegion(2, 0x70000, 0x73000, ZERO_HASH),
    );
    await expect(
      partialFlash(
        wrongFilesystem.asWrapper(),
        "V2",
        buildMicroPythonMap(new Uint8Array(64)),
        vi.fn(),
      ),
    ).rejects.toMatchObject({ code: "firmware-mismatch" });
    expect(flashPackets()).toHaveLength(0);
  });

  it("asks for pairing mode when the service is missing", async () => {
    const connection = new FakeConnection();
    connection.startInternalNotifications.mockRejectedValue(
      new Error("Characteristic not found."),
    );

    const error = await partialFlash(
      connection.asWrapper(),
      "V2",
      buildMicroPythonMap(new Uint8Array(64)),
      vi.fn(),
    ).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(DeviceError);
    expect((error as DeviceError).code).toBe("connection-error");
    expect((error as DeviceError).message).toContain("pairing mode");
  });

  it("still attempts full flash for non-MicroPython hex without the service", async () => {
    const connection = new FakeConnection();
    connection.startInternalNotifications.mockRejectedValue(
      new Error("Characteristic not found."),
    );

    await expect(
      partialFlash(connection.asWrapper(), "V2", new MemoryMap(), vi.fn()),
    ).resolves.toBe(PartialFlashResult.AttemptFullFlash);
  });

  it("does not use the MicroPython layout on V1", async () => {
    const connection = new FakeConnection();
    connection.regions.set(1, encodeRegion(1, 0x1c000, 0x67a4c, ZERO_HASH));
    connection.regions.set(2, encodeRegion(2, FS_START, FS_END, ZERO_HASH));

    await expect(
      partialFlash(
        connection.asWrapper(),
        "V1",
        buildMicroPythonMap(new Uint8Array(64)),
        vi.fn(),
      ),
    ).resolves.toBe(PartialFlashResult.AttemptFullFlash);
    expect(flashPackets()).toHaveLength(0);
  });
});
