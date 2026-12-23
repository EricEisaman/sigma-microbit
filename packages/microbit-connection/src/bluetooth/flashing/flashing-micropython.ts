import MemoryMap from "nrf-intel-hex";
import { RegionInfo } from "../services/partial-flashing-service.js";

/**
 * MicroPython V2 hex files carry a flash regions table at the end of a
 * flash page. The table describes the SoftDevice, MicroPython runtime,
 * and filesystem regions. The device-side partial flashing service
 * reports the same regions as Dal (runtime, index 1) and MakeCode
 * (filesystem, index 2), with the runtime hash set to the CRC32 of the
 * MicroPython version string in the low 4 bytes and zero padding in
 * the high 4 bytes. The filesystem region hash is zero.
 *
 * Table format (all values little-endian):
 * - Header, last 16 bytes of the page: magic 0x597f30fe, version u16,
 *   table length u16, region count u16, page size log2 u16, reserved
 *   u16, magic 0xc1b1d79d.
 * - One 16-byte row per region before the header: id u8, hash type u8,
 *   start page u16, length u32, then either an inline 8-byte hash
 *   (hash type 1) or a pointer to a version string whose CRC32 is the
 *   hash (hash type 2). Hash type 0 means no hash.
 */
const MAGIC_1 = 0x597f30fe;
const MAGIC_2 = 0xc1b1d79d;
const HEADER_BYTES = 16;
const ROW_BYTES = 16;
const PAGE_BYTES = 0x1000;
const FLASH_BYTES = 0x80000;
const RUNTIME_REGION_ID = 2;
const FILESYSTEM_REGION_ID = 3;

export interface MicroPythonLayout {
  runtime: RegionInfo;
  filesystem: RegionInfo;
  pageSize: number;
}

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; ++n) {
  let c = n;
  for (let k = 0; k < 8; ++k) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

export const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const bytesToHex = (bytes: Uint8Array): string =>
  Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0").toUpperCase())
    .join("");

const readCString = (memoryMap: MemoryMap, address: number): string | null => {
  const bytes = memoryMap.slicePad(address, 256);
  const end = bytes.indexOf(0);
  if (end <= 0) {
    return null;
  }
  return new TextDecoder().decode(bytes.subarray(0, end));
};

/**
 * Find the MicroPython runtime and filesystem regions in a MemoryMap
 * (typically from a hex file). Returns null when the hex does not
 * contain a valid MicroPython flash regions table.
 */
export const findMicroPythonLayout = (
  memoryMap: MemoryMap,
): MicroPythonLayout | null => {
  for (
    let pageEnd = PAGE_BYTES;
    pageEnd <= FLASH_BYTES;
    pageEnd += PAGE_BYTES
  ) {
    const header = memoryMap.slicePad(pageEnd - HEADER_BYTES, HEADER_BYTES);
    const view = new DataView(
      header.buffer,
      header.byteOffset,
      header.byteLength,
    );
    if (
      view.getUint32(0, true) !== MAGIC_1 ||
      view.getUint32(12, true) !== MAGIC_2
    ) {
      continue;
    }
    const version = view.getUint16(4, true);
    const tableLength = view.getUint16(6, true);
    const regionCount = view.getUint16(8, true);
    const pageSize = 2 ** view.getUint16(10, true);
    if (
      version !== 1 ||
      regionCount === 0 ||
      regionCount > 16 ||
      tableLength !== regionCount * ROW_BYTES ||
      pageSize !== PAGE_BYTES
    ) {
      continue;
    }
    const tableStart = pageEnd - HEADER_BYTES - tableLength;
    if (tableStart < 0) {
      continue;
    }

    let runtime: RegionInfo | undefined;
    let filesystem: RegionInfo | undefined;
    for (let i = 0; i < regionCount; ++i) {
      const row = memoryMap.slicePad(tableStart + i * ROW_BYTES, ROW_BYTES);
      const rowView = new DataView(row.buffer, row.byteOffset, row.byteLength);
      const id = rowView.getUint8(0);
      const hashType = rowView.getUint8(1);
      const start = rowView.getUint16(2, true) * pageSize;
      const length = rowView.getUint32(4, true);
      if (
        length === 0 ||
        start % pageSize !== 0 ||
        start + length > FLASH_BYTES
      ) {
        continue;
      }
      if (id === FILESYSTEM_REGION_ID) {
        filesystem = { start, end: start + length, hash: "" };
      } else if (id === RUNTIME_REGION_ID) {
        let hash = "";
        if (hashType === 1) {
          hash = bytesToHex(row.subarray(8, 16));
        } else if (hashType === 2) {
          const versionString = readCString(
            memoryMap,
            rowView.getUint32(8, true),
          );
          if (versionString === null) {
            return null;
          }
          const crc = crc32(new TextEncoder().encode(versionString));
          const crcBytes = new Uint8Array([
            crc & 0xff,
            (crc >>> 8) & 0xff,
            (crc >>> 16) & 0xff,
            (crc >>> 24) & 0xff,
          ]);
          hash = bytesToHex(crcBytes) + "00000000";
        }
        runtime = { start, end: start + length, hash };
      }
    }
    if (runtime && filesystem) {
      return { runtime, filesystem, pageSize };
    }
    return null;
  }
  return null;
};
