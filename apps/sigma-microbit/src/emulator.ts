export interface SimulatorSensor {
  id?: string;
  type?: string;
  min?: number;
  max?: number;
  value?: number;
}

export type SimulatorState = Record<string, SimulatorSensor>;

export interface EmulatorEvents {
  onSerial: (data: string) => void;
  onStatus: (text: string) => void;
  onError: (text: string) => void;
  onReady: (state: SimulatorState) => void;
  onRunRequest: () => void;
  getCode: () => string;
}

export interface Emulator {
  focus: () => void;
  stop: () => void;
  reset: () => void;
  setMuted: (muted: boolean) => void;
  sendSerial: (data: string) => void;
  setSensor: (id: string, value: number) => void;
  readonly ready: boolean;
}

const simulatorOrigin = "https://python-simulator.usermbit.org";

function decodeRadio(value: unknown): string {
  let bytes: Uint8Array;
  if (value instanceof Uint8Array) {
    bytes = value;
  } else if (value instanceof ArrayBuffer) {
    bytes = new Uint8Array(value);
  } else if (Array.isArray(value)) {
    bytes = new Uint8Array(
      value.filter((item): item is number => typeof item === "number"),
    );
  } else {
    return "\r\n[radio output]\r\n";
  }
  const payload =
    bytes.length >= 3 && bytes[0] === 1 && bytes[1] === 0 && bytes[2] === 1
      ? bytes.slice(3)
      : bytes;
  return "\r\n[radio] " + new TextDecoder().decode(payload) + "\r\n";
}

export function createEmulator(
  parent: HTMLElement,
  events: EmulatorEvents,
): Emulator {
  const iframe = document.createElement("iframe");
  iframe.className = "emulator-frame";
  iframe.title = "micro:bit MicroPython emulator";
  iframe.src = simulatorOrigin + "/v/0.2/simulator.html?color=indigo";
  iframe.allow = "autoplay";
  iframe.referrerPolicy = "strict-origin-when-cross-origin";
  parent.append(iframe);

  let ready = false;
  let muted = false;
  let started = false;
  const readyTimer = window.setTimeout(() => {
    if (!ready) {
      events.onError(
        "Emulator did not report ready. Check the internet connection, then reload.",
      );
    }
  }, 20000);

  const post = (message: Record<string, unknown>) => {
    iframe.contentWindow?.postMessage(message, simulatorOrigin);
  };

  const flash = (code: string) => {
    if (!ready) {
      events.onStatus("Emulator loading...");
      return;
    }
    post({
      kind: "flash",
      filesystem: {
        "main.py": new TextEncoder().encode(code),
      },
    });
    events.onStatus("Running on Emulator Board");
  };

  window.addEventListener("message", (event) => {
    if (event.origin !== simulatorOrigin) {
      return;
    }
    if (event.source !== iframe.contentWindow) {
      return;
    }
    const data = event.data as {
      kind?: unknown;
      data?: unknown;
      state?: unknown;
      error?: unknown;
    } | null;
    if (!data || typeof data.kind !== "string") {
      return;
    }
    switch (data.kind) {
      case "ready": {
        ready = true;
        post({ kind: muted ? "mute" : "unmute" });
        window.clearTimeout(readyTimer);
        events.onStatus("Press play on the micro:bit");
        events.onReady(
          data.state && typeof data.state === "object"
            ? (data.state as SimulatorState)
            : {},
        );
        break;
      }
      case "request_flash":
        started = true;
        events.onRunRequest();
        flash(events.getCode());
        break;
      case "serial_output":
        if (typeof data.data === "string") {
          events.onSerial(data.data);
        }
        break;
      case "radio_output":
        events.onSerial(decodeRadio(data.data));
        break;
      case "internal_error":
        events.onError(
          data.error instanceof Error ? data.error.message : String(data.error),
        );
        break;
      default:
        break;
    }
  });

  return {
    focus: () => iframe.focus(),
    stop: () => {
      if (!started) {
        events.onStatus("Press play on the micro:bit");
        return;
      }
      post({ kind: "stop" });
      events.onStatus("Press play on the micro:bit");
    },
    reset: () => {
      if (!started) {
        events.onStatus("Press play on the micro:bit");
        return;
      }
      post({ kind: "reset" });
      events.onStatus("Emulator reset");
    },
    setMuted: (nextMuted) => {
      muted = nextMuted;
      if (ready) {
        post({ kind: muted ? "mute" : "unmute" });
      }
    },
    sendSerial: (data) => {
      post({ kind: "serial_input", data });
    },
    setSensor: (id, value) => {
      post({ kind: "set_value", id, value });
    },
    get ready() {
      return ready;
    },
  };
}
