import { describe, expect, it } from "vitest";
import {
  BLUETOOTH_UART_CHUNK_BYTES,
  IncrementalUtf8Decoder,
  REPL_EXECUTE_PASTE,
  REPL_INTERRUPT,
  REPL_PASTE_MODE,
  REPL_SOFT_RESET,
  TransmissionCancelledError,
  USB_WRITE_CHUNK_BYTES,
  chunkBytes,
  chunkUtf8,
  encodeUtf8,
  ensureTrailingNewline,
  normalizeCode,
} from "../src/transmission";

const joined = (chunks: Uint8Array[]): Uint8Array => {
  const result = new Uint8Array(
    chunks.reduce((total, chunk) => total + chunk.byteLength, 0),
  );
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return result;
};

describe("transmission constants", () => {
  it("uses conservative USB and Bluetooth packet sizes", () => {
    expect(USB_WRITE_CHUNK_BYTES).toBe(128);
    expect(BLUETOOTH_UART_CHUNK_BYTES).toBe(20);
  });

  it("uses the MicroPython REPL control bytes", () => {
    expect(REPL_INTERRUPT).toBe("\x03");
    expect(REPL_PASTE_MODE).toBe("\x05");
    expect(REPL_EXECUTE_PASTE).toBe("\x04");
    expect(REPL_SOFT_RESET).toBe("\x04");
  });

  it("marks cancellation as AbortError for UI filtering", () => {
    const error = new TransmissionCancelledError();
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("AbortError");
    expect(error.message).toBe("Transmission cancelled.");
  });
});

describe("code normalization", () => {
  it("normalizes CRLF and lone CR without changing other bytes", () => {
    expect(normalizeCode("a\r\nb\rc\n\x03")).toBe("a\nb\nc\n\x03");
  });

  it("adds exactly one trailing newline when needed", () => {
    expect(ensureTrailingNewline("")).toBe("\n");
    expect(ensureTrailingNewline("print(1)")).toBe("print(1)\n");
    expect(ensureTrailingNewline("print(1)\n")).toBe("print(1)\n");
    expect(ensureTrailingNewline("print(1)\n\n")).toBe("print(1)\n\n");
  });
});

describe("chunkUtf8", () => {
  it("returns no chunks for empty input", () => {
    expect(chunkUtf8("", 20)).toEqual([]);
  });

  it("preserves exact bytes and respects the byte limit", () => {
    const text = "abc\r\n\x03\x05\x04 σ 😀 e\u0301";
    const chunks = chunkUtf8(text, 7);
    expect(chunks.every((chunk) => chunk.byteLength <= 7)).toBe(true);
    expect(joined(chunks)).toEqual(encodeUtf8(text));
  });

  it("never splits a four-byte code point", () => {
    expect(chunkUtf8("a😀b", 4)).toEqual([
      encodeUtf8("a"),
      encodeUtf8("😀"),
      encodeUtf8("b"),
    ]);
    expect(chunkUtf8("a😀b", 5)).toEqual([encodeUtf8("a😀"), encodeUtf8("b")]);
  });

  it("may split between combining characters but preserves bytes", () => {
    const chunks = chunkUtf8("abce\u0301", 4);
    expect(chunks).toEqual([encodeUtf8("abce"), encodeUtf8("\u0301")]);
    expect(joined(chunks)).toEqual(encodeUtf8("abce\u0301"));
  });

  it("chunks long terminal pastes at Bluetooth size", () => {
    const text = "σ".repeat(100) + "😀".repeat(100);
    const chunks = chunkUtf8(text, BLUETOOTH_UART_CHUNK_BYTES);
    expect(chunks.length).toBeGreaterThan(10);
    expect(
      chunks.every((chunk) => chunk.byteLength <= BLUETOOTH_UART_CHUNK_BYTES),
    ).toBe(true);
    expect(joined(chunks)).toEqual(encodeUtf8(text));
  });

  it.each([0, 3, 4.5, Number.NaN])(
    "rejects invalid maxBytes %s",
    (maxBytes) => {
      expect(() => chunkUtf8("abc", maxBytes)).toThrow(RangeError);
    },
  );
});

describe("chunkBytes", () => {
  it("returns exact independent copies from a subarray", () => {
    const backing = new Uint8Array([9, 1, 2, 3, 9]);
    const chunks = chunkBytes(backing.subarray(1, 4), 2);
    expect(chunks).toEqual([new Uint8Array([1, 2]), new Uint8Array([3])]);

    backing[1] = 99;
    expect(chunks[0]).toEqual(new Uint8Array([1, 2]));
  });

  it("returns no chunks for empty input", () => {
    expect(chunkBytes(new Uint8Array(), 20)).toEqual([]);
  });

  it.each([0, -1, 1.5, Number.NaN])(
    "rejects invalid maxBytes %s",
    (maxBytes) => {
      expect(() => chunkBytes(new Uint8Array([1]), maxBytes)).toThrow(
        RangeError,
      );
    },
  );
});

describe("IncrementalUtf8Decoder", () => {
  it("reassembles UTF-8 split across packets", () => {
    const decoder = new IncrementalUtf8Decoder();
    const bytes = encodeUtf8("σ😀");
    expect(decoder.decode(bytes.slice(0, 1))).toBe("");
    expect(decoder.decode(bytes.slice(1, 3))).toBe("σ");
    expect(decoder.decode(bytes.slice(3))).toBe("😀");
  });

  it("passes REPL control bytes through unchanged", () => {
    const decoder = new IncrementalUtf8Decoder();
    expect(decoder.decode(new Uint8Array([13, 10, 3, 5, 4]))).toBe(
      "\r\n\x03\x05\x04",
    );
  });

  it("replaces invalid bytes instead of throwing", () => {
    const decoder = new IncrementalUtf8Decoder();
    expect(decoder.decode(new Uint8Array([0xff, 0x61]))).toBe("\uFFFD" + "a");
  });

  it("flushes an incomplete sequence and can be reused", () => {
    const decoder = new IncrementalUtf8Decoder();
    expect(decoder.decode(new Uint8Array([0xf0, 0x9f]))).toBe("");
    expect(decoder.flush()).toBe("\uFFFD");
    expect(decoder.decode(encodeUtf8("ok"))).toBe("ok");
  });

  it("reset discards a partial sequence from the previous device", () => {
    const decoder = new IncrementalUtf8Decoder();
    expect(decoder.decode(new Uint8Array([0xf0, 0x9f]))).toBe("");
    decoder.reset();
    expect(decoder.decode(encodeUtf8("new"))).toBe("new");
  });
});
