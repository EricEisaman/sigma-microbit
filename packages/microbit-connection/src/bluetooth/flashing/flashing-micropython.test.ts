import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import MemoryMap from "nrf-intel-hex";
import { crc32, findMicroPythonLayout } from "./flashing-micropython.js";

const VERSION_STRING =
  "micro:bit v2.1.2+0697c6d on 2023-10-30; MicroPython v1.18 on 2023-10-30";
const RUNTIME_HASH = "E627040600000000";

interface TableOptions {
  runtimeHashType?: number;
  includeFilesystem?: boolean;
  magic2?: number;
  version?: number;
}

const buildMicroPythonMap = (
  options: TableOptions = {},
  filesystemData?: Uint8Array,
): MemoryMap => {
  const {
    runtimeHashType = 2,
    includeFilesystem = true,
    magic2 = 0xc1b1d79d,
    version = 1,
  } = options;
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
  row(1, 2, runtimeHashType, 0x1c, 0x4ba4c, 0x5db20);
  row(2, includeFilesystem ? 3 : 9, 0, 0x6d, 0x6000, 0);
  const header = 3 * 16;
  view.setUint32(header, 0x597f30fe, true);
  view.setUint16(header + 4, version, true);
  view.setUint16(header + 6, 3 * 16, true);
  view.setUint16(header + 8, 3, true);
  view.setUint16(header + 10, 12, true);
  view.setUint32(header + 12, magic2, true);

  const blocks: [number, Uint8Array][] = [
    [0x5db20, new Uint8Array(new TextEncoder().encode(VERSION_STRING + "\0"))],
    [0x67fc0, table],
  ];
  if (filesystemData) {
    blocks.push([0x6d000, filesystemData]);
  }
  return new MemoryMap(blocks);
};

describe("crc32", () => {
  it("matches the standard check value", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("hashes the MicroPython version string to the device hash", () => {
    expect(crc32(new TextEncoder().encode(VERSION_STRING))).toBe(0x060427e6);
  });
});

describe("findMicroPythonLayout", () => {
  it("reads the layout from the bundled MicroPython V2 hex", () => {
    const hex = readFileSync(
      resolve(
        __dirname,
        "../../../../../hex-files/microbit-micropython-v2.hex",
      ),
      "utf-8",
    );
    const layout = findMicroPythonLayout(MemoryMap.fromHex(hex));
    expect(layout).toEqual({
      runtime: { start: 0x1c000, end: 0x67a4c, hash: RUNTIME_HASH },
      filesystem: { start: 0x6d000, end: 0x73000, hash: "" },
      pageSize: 0x1000,
    });
  });

  it("reads a synthetic layout with a version string hash", () => {
    const layout = findMicroPythonLayout(buildMicroPythonMap());
    expect(layout?.runtime).toEqual({
      start: 0x1c000,
      end: 0x67a4c,
      hash: RUNTIME_HASH,
    });
    expect(layout?.filesystem).toEqual({
      start: 0x6d000,
      end: 0x73000,
      hash: "",
    });
  });

  it("reads an inline runtime hash", () => {
    const map = buildMicroPythonMap({ runtimeHashType: 1 });
    // Inline hash bytes live in the runtime row at table offset 16 + 8.
    const table = map.slicePad(0x67fc0, 64);
    table.set([0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08], 24);
    map.set(0x67fc0, table);
    expect(findMicroPythonLayout(map)?.runtime.hash).toBe("0102030405060708");
  });

  it("reports an empty hash when the runtime has no hash", () => {
    const layout = findMicroPythonLayout(
      buildMicroPythonMap({ runtimeHashType: 0 }),
    );
    expect(layout?.runtime.hash).toBe("");
  });

  it("returns null without a regions table", () => {
    expect(findMicroPythonLayout(new MemoryMap())).toBeNull();
    expect(
      findMicroPythonLayout(
        new MemoryMap([[0x1000, new Uint8Array([1, 2, 3, 4])]]),
      ),
    ).toBeNull();
  });

  it("returns null for a bad magic, version, or missing filesystem", () => {
    expect(
      findMicroPythonLayout(buildMicroPythonMap({ magic2: 0x12345678 })),
    ).toBeNull();
    expect(
      findMicroPythonLayout(buildMicroPythonMap({ version: 2 })),
    ).toBeNull();
    expect(
      findMicroPythonLayout(buildMicroPythonMap({ includeFilesystem: false })),
    ).toBeNull();
  });
});
