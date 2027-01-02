import { afterEach, describe, expect, it, vi } from "vitest";
import { createEmulator } from "../src/emulator";

type Posted = {
  message: Record<string, unknown>;
  origin: string;
};

type MessageHandler = (event: MessageEvent) => void;

function setup() {
  const posted: Posted[] = [];
  const contentWindow = {
    postMessage: vi.fn((message: Record<string, unknown>, origin: string) => {
      posted.push({ message, origin });
    }),
  };
  const iframe = {
    className: "",
    title: "",
    src: "",
    allow: "",
    referrerPolicy: "",
    contentWindow,
    focus: vi.fn(),
  };
  let handler: MessageHandler | undefined;
  vi.stubGlobal("document", {
    createElement: vi.fn(() => iframe),
  });
  vi.stubGlobal("window", {
    setTimeout: vi.fn(() => 1),
    clearTimeout: vi.fn(),
    addEventListener: vi.fn((_type: string, next: MessageHandler) => {
      handler = next;
    }),
  });
  const parent = { append: vi.fn() };
  const events = {
    onSerial: vi.fn(),
    onStatus: vi.fn(),
    onError: vi.fn(),
    onReady: vi.fn(),
    onRunRequest: vi.fn(),
    getCode: vi.fn(() => "import music\n"),
  };
  const emulator = createEmulator(parent as unknown as HTMLElement, events);
  const send = (data: unknown) => {
    handler?.({
      origin: "https://python-simulator.usermbit.org",
      source: contentWindow,
      data,
    } as unknown as MessageEvent);
  };
  return { emulator, events, iframe, posted, send };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Emulator protocol", () => {
  it("sends code only after board play request", () => {
    const { emulator, events, posted, send } = setup();
    const kinds = () => posted.map((entry) => entry.message.kind);
    emulator.setMuted(true);
    send({ kind: "ready", state: {} });
    expect(kinds()).toEqual(["mute"]);
    expect(events.onStatus).toHaveBeenCalledWith("Press play on the micro:bit");
    emulator.stop();
    emulator.reset();
    expect(kinds()).toEqual(["mute"]);
    send({ kind: "request_flash" });
    expect(events.onRunRequest).toHaveBeenCalledTimes(1);
    expect(kinds()).toEqual(["mute", "flash"]);
    const flash = posted.find((entry) => entry.message.kind === "flash");
    const filesystem = flash?.message.filesystem as Record<string, Uint8Array>;
    expect(new TextDecoder().decode(filesystem["main.py"])).toBe(
      "import music\n",
    );
    emulator.stop();
    emulator.reset();
    expect(kinds()).toEqual(["mute", "flash", "stop", "reset"]);
  });

  it("focuses board without exposing flash", () => {
    const { emulator, iframe } = setup();
    emulator.focus();
    expect(iframe.focus).toHaveBeenCalledTimes(1);
    expect("flash" in emulator).toBe(false);
  });
});
