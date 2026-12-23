export const USB_WRITE_CHUNK_BYTES = 128;
export const BLUETOOTH_UART_CHUNK_BYTES = 20;
export const BLUETOOTH_UART_PACING_MS = 8;

export const REPL_INTERRUPT = "\x03";
export const REPL_PASTE_MODE = "\x05";
export const REPL_EXECUTE_PASTE = "\x04";
export const REPL_SOFT_RESET = "\x04";

export class TransmissionCancelledError extends Error {
  constructor(message = "Transmission cancelled.") {
    super(message);
    this.name = "AbortError";
  }
}

export function normalizeCode(code: string): string {
  return code.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
}

export function ensureTrailingNewline(code: string): string {
  return code.endsWith("\n") ? code : code + "\n";
}

export function encodeUtf8(data: string): Uint8Array {
  return new TextEncoder().encode(data);
}

/**
 * Split text into exact UTF-8 byte chunks without splitting a Unicode
 * code point. A chunk may be smaller than maxBytes when the next code
 * point would cross the limit.
 */
export function chunkUtf8(data: string, maxBytes: number): Uint8Array[] {
  if (!Number.isInteger(maxBytes) || maxBytes < 4) {
    throw new RangeError("maxBytes must be an integer of at least 4.");
  }
  if (data.length === 0) {
    return [];
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let current: number[] = [];

  for (const character of data) {
    const bytes = encoder.encode(character);
    if (current.length > 0 && current.length + bytes.length > maxBytes) {
      chunks.push(Uint8Array.from(current));
      current = [];
    }
    current.push(...bytes);
  }
  if (current.length > 0) {
    chunks.push(Uint8Array.from(current));
  }
  return chunks;
}

/**
 * Split bytes into independent copies. Copying matters for Bluetooth:
 * a subarray view must never leak bytes outside the intended packet.
 */
export function chunkBytes(data: Uint8Array, maxBytes: number): Uint8Array[] {
  if (!Number.isInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("maxBytes must be a positive integer.");
  }
  const chunks: Uint8Array[] = [];
  for (let index = 0; index < data.byteLength; index += maxBytes) {
    chunks.push(data.slice(index, index + maxBytes));
  }
  return chunks;
}

/**
 * Decode a byte stream whose packets may split a UTF-8 sequence.
 * Invalid or incomplete trailing bytes become U+FFFD on flush/reset
 * boundaries rather than being silently retained for the next device.
 */
export class IncrementalUtf8Decoder {
  private decoder = new TextDecoder("utf-8", { fatal: false });

  decode(data: Uint8Array): string {
    return this.decoder.decode(data, { stream: true });
  }

  flush(): string {
    const text = this.decoder.decode();
    this.reset();
    return text;
  }

  reset(): void {
    this.decoder = new TextDecoder("utf-8", { fatal: false });
  }
}
