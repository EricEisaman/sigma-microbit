import { describe, expect, it, vi } from "vitest";
import {
  MicrobitDeviceCore,
  type BackgroundError,
  type BluetoothConnectionLike,
  type BoardVersion,
  type DeviceCoreDependencies,
  type FlashOptionsLike,
  type StatusChange,
  type UsbConnectionLike,
} from "../src/device-core";
import { encodeUtf8 } from "../src/transmission";

type ListenerEvent =
  | { status: string }
  | { data: string }
  | { value: Uint8Array }
  | { error: unknown; event: string }
  | undefined;
type Listener = (data: ListenerEvent) => void;

class FakeUsbConnection implements UsbConnectionLike {
  status = "NoAuthorizedDevice";
  boardVersionValue: BoardVersion = "V2";
  boardVersionError?: Error;
  availabilityValue = "available";
  writes: string[] = [];
  resetCalls = 0;
  connectCalls = 0;
  disconnectCalls = 0;
  flashDataSources: Array<(boardVersion: BoardVersion) => Promise<string>> = [];
  flashOptions: FlashOptionsLike[] = [];
  flashedHex: string[] = [];
  connectImpl?: () => Promise<void>;
  disconnectImpl?: () => Promise<void>;
  writeImpl?: (data: string) => Promise<void>;
  resetImpl?: () => Promise<void>;
  flashImpl?: (
    dataSource: (boardVersion: BoardVersion) => Promise<string>,
    options: FlashOptionsLike,
  ) => Promise<void>;
  private listeners = new Map<string, Listener[]>();

  checkAvailability(): Promise<string> {
    return Promise.resolve(this.availabilityValue);
  }

  async connect(): Promise<void> {
    this.connectCalls += 1;
    await this.connectImpl?.();
    this.emitStatus("Connected");
  }

  async disconnect(): Promise<void> {
    this.disconnectCalls += 1;
    await this.disconnectImpl?.();
    this.emitStatus("Disconnected");
  }

  getBoardVersion(): string {
    if (this.boardVersionError) {
      throw this.boardVersionError;
    }
    return this.boardVersionValue;
  }

  async serialWrite(data: string): Promise<void> {
    this.writes.push(data);
    await this.writeImpl?.(data);
  }

  async softwareReset(): Promise<void> {
    this.resetCalls += 1;
    await this.resetImpl?.();
  }

  async flash(
    dataSource: (boardVersion: BoardVersion) => Promise<string>,
    options: FlashOptionsLike,
  ): Promise<void> {
    this.flashDataSources.push(dataSource);
    this.flashOptions.push(options);
    if (this.flashImpl) {
      await this.flashImpl(dataSource, options);
      return;
    }
    const hex = await dataSource(this.boardVersionValue);
    this.flashedHex.push(hex);
    options.progress("Flashing", 0.5);
  }

  addEventListener(
    type: "status",
    listener: (change: StatusChange) => void,
  ): void;
  addEventListener(
    type: "serialdata",
    listener: (data: { data: string }) => void,
  ): void;
  addEventListener(type: "serialreset", listener: () => void): void;
  addEventListener(
    type: "backgrounderror",
    listener: (data: BackgroundError) => void,
  ): void;
  addEventListener(type: string, listener: unknown): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener as Listener);
    this.listeners.set(type, listeners);
  }

  emitStatus(status: string): void {
    this.status = status;
    this.emit("status", { status });
  }

  emitSerial(data: string): void {
    this.emit("serialdata", { data });
  }

  emitSerialReset(): void {
    this.emit("serialreset", undefined);
  }

  emitError(error: unknown): void {
    this.emit("backgrounderror", { error, event: "serialdata" });
  }

  private emit(type: string, data: ListenerEvent): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(data);
    }
  }
}

class FakeBluetoothConnection implements BluetoothConnectionLike {
  status = "NoAuthorizedDevice";
  boardVersionValue: BoardVersion = "V2";
  boardVersionError?: Error;
  availabilityValue = "available";
  writes: Uint8Array[] = [];
  connectCalls = 0;
  disconnectCalls = 0;
  connectImpl?: () => Promise<void>;
  disconnectImpl?: () => Promise<void>;
  writeImpl?: (data: Uint8Array) => Promise<void>;
  flashDataSources: Array<(boardVersion: BoardVersion) => Promise<string>> = [];
  flashOptions: FlashOptionsLike[] = [];
  flashedHex: string[] = [];
  flashImpl?: (
    dataSource: (boardVersion: BoardVersion) => Promise<string>,
    options: FlashOptionsLike,
  ) => Promise<void>;
  private listeners = new Map<string, Listener[]>();

  checkAvailability(): Promise<string> {
    return Promise.resolve(this.availabilityValue);
  }

  async connect(): Promise<void> {
    this.connectCalls += 1;
    await this.connectImpl?.();
    this.emitStatus("Connected");
  }

  async disconnect(): Promise<void> {
    this.disconnectCalls += 1;
    await this.disconnectImpl?.();
    this.emitStatus("Disconnected");
  }

  getBoardVersion(): string {
    if (this.boardVersionError) {
      throw this.boardVersionError;
    }
    return this.boardVersionValue;
  }

  async uartWrite(data: Uint8Array): Promise<void> {
    this.writes.push(data.slice());
    await this.writeImpl?.(data);
  }

  async flash(
    dataSource: (boardVersion: BoardVersion) => Promise<string>,
    options: FlashOptionsLike,
  ): Promise<void> {
    this.flashDataSources.push(dataSource);
    this.flashOptions.push(options);
    try {
      if (this.flashImpl) {
        await this.flashImpl(dataSource, options);
        return;
      }
      const hex = await dataSource(this.boardVersionValue);
      this.flashedHex.push(hex);
      options.progress("PartialFlashing", 0.5);
    } finally {
      // The real connection always disconnects after a flash attempt
      // because the application processor reboots.
      this.emitStatus("Disconnected");
    }
  }

  addEventListener(
    type: "status",
    listener: (change: StatusChange) => void,
  ): void;
  addEventListener(
    type: "uartdata",
    listener: (data: { value: Uint8Array }) => void,
  ): void;
  addEventListener(
    type: "backgrounderror",
    listener: (data: BackgroundError) => void,
  ): void;
  addEventListener(type: string, listener: unknown): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener as Listener);
    this.listeners.set(type, listeners);
  }

  emitStatus(status: string): void {
    this.status = status;
    this.emit("status", { status });
  }

  emitUart(value: Uint8Array): void {
    this.emit("uartdata", { value });
  }

  emitError(error: unknown): void {
    this.emit("backgrounderror", { error, event: "uartdata" });
  }

  private emit(type: string, data: ListenerEvent): void {
    for (const listener of this.listeners.get(type) ?? []) {
      listener(data);
    }
  }
}

const deferred = () => {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
};

const joinedBytes = (chunks: Uint8Array[]): Uint8Array => {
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

function createHarness(dependencies: Partial<DeviceCoreDependencies> = {}) {
  const usb = new FakeUsbConnection();
  const bluetooth = new FakeBluetoothConnection();
  const events = {
    onStatus: vi.fn(),
    onSerial: vi.fn(),
    onSerialReset: vi.fn(),
    onError: vi.fn(),
  };
  const delays: number[] = [];
  const loadRuntimeHex = vi.fn((version: BoardVersion) =>
    Promise.resolve("runtime-" + version),
  );
  const buildHex = vi.fn(
    (runtimeHex: string, mainPy: string) => runtimeHex + "\n" + mainPy,
  );
  const core = new MicrobitDeviceCore({
    usb,
    bluetooth,
    events,
    loadRuntimeHex,
    buildHex,
    delay: (ms) => {
      delays.push(ms);
      return Promise.resolve();
    },
    ...dependencies,
  });
  return { core, usb, bluetooth, events, delays, loadRuntimeHex, buildHex };
}

async function connectBluetooth(harness: ReturnType<typeof createHarness>) {
  harness.core.setTransport("bluetooth");
  await harness.core.connect();
  harness.bluetooth.writes = [];
  harness.delays.length = 0;
  vi.clearAllMocks();
}

describe("transport selection and connection", () => {
  it("defaults to USB and delegates availability", async () => {
    const { core, usb, bluetooth } = createHarness();
    usb.availabilityValue = "usb-available";
    bluetooth.availabilityValue = "bluetooth-available";

    expect(core.snapshot).toEqual({
      transport: "usb",
      status: "NoAuthorizedDevice",
      connected: false,
      boardVersion: undefined,
      canSend: true,
    });
    await expect(core.availability()).resolves.toBe("usb-available");
    await expect(core.availability("bluetooth")).resolves.toBe(
      "bluetooth-available",
    );
  });

  it("creates Bluetooth lazily and only once", async () => {
    const usb = new FakeUsbConnection();
    const bluetooth = new FakeBluetoothConnection();
    const createBluetoothConnection = vi.fn(() => bluetooth);
    const core = new MicrobitDeviceCore({
      usb,
      createBluetoothConnection,
      events: {
        onStatus: vi.fn(),
        onSerial: vi.fn(),
        onSerialReset: vi.fn(),
        onError: vi.fn(),
      },
      loadRuntimeHex: (version) => Promise.resolve("runtime-" + version),
      buildHex: (runtime, main) => runtime + main,
      delay: () => Promise.resolve(),
    });

    expect(createBluetoothConnection).not.toHaveBeenCalled();
    await core.availability("bluetooth");
    core.setTransport("bluetooth");
    await core.connect();
    expect(createBluetoothConnection).toHaveBeenCalledTimes(1);
    expect(core.snapshot).toMatchObject({
      transport: "bluetooth",
      connected: true,
      boardVersion: "V2",
      canSend: true,
    });
  });

  it("keeps USB selected when Bluetooth creation fails or is missing", async () => {
    const failing = createHarness({
      bluetooth: undefined,
      createBluetoothConnection: () => {
        throw new Error("no bluetooth");
      },
    });
    expect(() => failing.core.setTransport("bluetooth")).toThrow(
      "no bluetooth",
    );
    expect(failing.core.transport).toBe("usb");
    await expect(failing.core.availability("bluetooth")).rejects.toThrow(
      "no bluetooth",
    );

    const missing = createHarness({ bluetooth: undefined });
    expect(() => missing.core.setTransport("bluetooth")).toThrow(
      "Bluetooth is not available in this browser.",
    );
    expect(missing.core.transport).toBe("usb");
  });

  it("switches while disconnected and emits status", () => {
    const { core, events } = createHarness();
    core.setTransport("usb");
    expect(events.onStatus).not.toHaveBeenCalled();
    core.setTransport("bluetooth");
    expect(events.onStatus).toHaveBeenCalledWith(
      "NoAuthorizedDevice",
      false,
      "bluetooth",
      undefined,
    );
  });

  it("connects to a named transport and treats reconnect as a no-op", async () => {
    const harness = createHarness();
    await harness.core.connect("bluetooth");
    await harness.core.connect();
    await harness.core.connect("bluetooth");
    expect(harness.bluetooth.connectCalls).toBe(1);
    expect(harness.events.onStatus).toHaveBeenCalledWith(
      "Connected",
      true,
      "bluetooth",
      "V2",
    );
    await expect(harness.core.connect("usb")).rejects.toThrow(
      "Disconnect before switching connection type.",
    );
  });

  it("dedupes concurrent connects and blocks switching while connecting", async () => {
    const harness = createHarness();
    const gate = deferred();
    harness.usb.connectImpl = () => gate.promise;

    const first = harness.core.connect();
    const second = harness.core.connect();
    expect(harness.usb.connectCalls).toBe(1);
    expect(() => harness.core.setTransport("bluetooth")).toThrow(
      "Disconnect before switching connection type.",
    );
    await expect(harness.core.disconnect()).rejects.toThrow(
      "Wait for connection to finish before disconnecting.",
    );

    gate.resolve();
    await Promise.all([first, second]);
    expect(harness.core.connected).toBe(true);
  });

  it("propagates connect failure and allows retry", async () => {
    const harness = createHarness();
    harness.usb.connectImpl = () => Promise.reject(new Error("cancelled"));
    await expect(harness.core.connect()).rejects.toThrow("cancelled");
    expect(harness.core.connected).toBe(false);

    harness.usb.connectImpl = undefined;
    await harness.core.connect();
    expect(harness.core.connected).toBe(true);
  });

  it("does not fail connect when board version is unavailable", async () => {
    const harness = createHarness();
    harness.usb.boardVersionError = new Error("unknown board");
    await harness.core.connect();
    expect(harness.core.connected).toBe(true);
    expect(harness.core.boardVersion).toBeUndefined();
  });
});

describe("outgoing transmission", () => {
  it("chunks USB writes by UTF-8 bytes and preserves order", async () => {
    const harness = createHarness();
    await harness.core.connect();
    const text = "σ".repeat(100) + "😀".repeat(50);
    await harness.core.write(text);

    expect(harness.usb.writes.join("")).toBe(text);
    expect(
      harness.usb.writes.every((write) => encodeUtf8(write).byteLength <= 128),
    ).toBe(true);
    expect(harness.bluetooth.writes).toEqual([]);
  });

  it("serializes concurrent writes through one queue", async () => {
    const harness = createHarness();
    await harness.core.connect();
    const gate = deferred();
    harness.usb.writeImpl = (data) =>
      data === "first" ? gate.promise : Promise.resolve();

    const first = harness.core.write("first");
    const second = harness.core.write("second");
    expect(harness.usb.writes).toEqual(["first"]);
    gate.resolve();
    await Promise.all([first, second]);
    expect(harness.usb.writes).toEqual(["first", "second"]);
  });

  it("chunks Bluetooth UART writes to 20 bytes with pacing", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    const text = "σ".repeat(30) + "😀".repeat(10);
    await harness.core.write(text);

    expect(joinedBytes(harness.bluetooth.writes)).toEqual(encodeUtf8(text));
    expect(
      harness.bluetooth.writes.every((write) => write.byteLength <= 20),
    ).toBe(true);
    expect(harness.delays).toEqual(
      Array(harness.bluetooth.writes.length - 1).fill(8),
    );
    expect(harness.usb.writes).toEqual([]);
  });

  it("uses the default delay for Bluetooth pacing", async () => {
    const bluetooth = new FakeBluetoothConnection();
    const core = new MicrobitDeviceCore({
      usb: new FakeUsbConnection(),
      bluetooth,
      events: {
        onStatus: vi.fn(),
        onSerial: vi.fn(),
        onSerialReset: vi.fn(),
        onError: vi.fn(),
      },
      loadRuntimeHex: (version) => Promise.resolve("runtime-" + version),
      buildHex: (runtime, main) => runtime + main,
    });
    core.setTransport("bluetooth");
    await core.connect();
    await core.write("x".repeat(21));
    expect(bluetooth.writes.map((write) => write.byteLength)).toEqual([20, 1]);
  });

  it("rejects writes when disconnected or silently dropped while queued", async () => {
    const harness = createHarness();
    await expect(harness.core.write("x")).rejects.toThrow(
      "Connect a micro:bit first.",
    );

    await harness.core.connect();
    const gate = deferred();
    harness.usb.writeImpl = (data) =>
      data === "active" ? gate.promise : Promise.resolve();
    const active = harness.core.write("active");
    const queued = harness.core.write("queued");
    const queuedRejection = expect(queued).rejects.toThrow(
      "Connect a micro:bit first.",
    );
    harness.usb.status = "Disconnected";
    gate.resolve();
    await active;
    await queuedRejection;
    expect(harness.usb.writes).toEqual(["active"]);
  });

  it("treats empty writes as no-ops", async () => {
    const harness = createHarness();
    await harness.core.connect();
    await harness.core.write("");
    expect(harness.usb.writes).toEqual([]);
  });
});

describe("incoming transmission", () => {
  it("forwards active USB serial, reset, and errors only", async () => {
    const harness = createHarness();
    await harness.core.connect();
    vi.clearAllMocks();

    harness.usb.emitSerial("hello");
    harness.usb.emitSerialReset();
    harness.usb.emitError("boom");
    harness.bluetooth.emitUart(encodeUtf8("stale"));
    harness.bluetooth.emitError(new Error("stale bluetooth"));
    harness.bluetooth.emitStatus("Connected");

    expect(harness.events.onSerial).toHaveBeenCalledTimes(1);
    expect(harness.events.onSerial).toHaveBeenCalledWith("hello", "usb");
    expect(harness.events.onSerialReset).toHaveBeenCalledWith("usb");
    expect(harness.events.onError).toHaveBeenCalledTimes(1);
    expect(harness.events.onError).toHaveBeenCalledWith("boom", "usb");
    expect(harness.core.transport).toBe("usb");
  });

  it("decodes Bluetooth UART split across packets", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    const bytes = encodeUtf8("σ😀\r\n>>> ");

    harness.bluetooth.emitUart(bytes.slice(0, 1));
    expect(harness.events.onSerial).not.toHaveBeenCalled();
    harness.bluetooth.emitUart(bytes.slice(1, 4));
    harness.bluetooth.emitUart(bytes.slice(4));
    harness.usb.emitSerial("stale usb");
    harness.bluetooth.emitError(new Error("ble error"));

    expect(harness.events.onSerial.mock.calls).toEqual([
      ["σ", "bluetooth"],
      ["😀\r\n>>> ", "bluetooth"],
    ]);
    expect(harness.events.onError).toHaveBeenCalledWith(
      "ble error",
      "bluetooth",
    );
  });

  it("flushes partial Bluetooth UTF-8 on disconnect and ignores late data", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    harness.bluetooth.emitUart(new Uint8Array([0xf0, 0x9f]));
    await harness.core.disconnect();

    expect(harness.events.onSerial).toHaveBeenCalledWith("\uFFFD", "bluetooth");
    harness.core.setTransport("usb");
    vi.clearAllMocks();
    harness.bluetooth.emitUart(encodeUtf8("late"));
    expect(harness.events.onSerial).not.toHaveBeenCalled();
  });
});

describe("REPL control", () => {
  it("runs normalized code through USB paste mode", async () => {
    const harness = createHarness();
    await harness.core.connect();
    harness.usb.writes = [];
    harness.delays.length = 0;

    await harness.core.run("print('σ')\r\nprint(42)");

    expect(harness.usb.writes.join("")).toBe(
      "\r\x03\x03\x05print('σ')\nprint(42)\n\x04",
    );
    expect(harness.delays).toEqual([180, 140, 80, 80]);
  });

  it("runs empty and long code through Bluetooth paste mode", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);

    await harness.core.run("");
    expect(joinedBytes(harness.bluetooth.writes)).toEqual(
      encodeUtf8("\r\x03\x03\x05\n\x04"),
    );

    harness.bluetooth.writes = [];
    harness.delays.length = 0;
    const code = "print('" + "σ".repeat(80) + "')";
    await harness.core.run(code);
    expect(joinedBytes(harness.bluetooth.writes)).toEqual(
      encodeUtf8("\r\x03\x03\x05" + code + "\n\x04"),
    );
    expect(
      harness.bluetooth.writes.every((write) => write.byteLength <= 20),
    ).toBe(true);
    expect(harness.delays.filter((delay) => delay !== 8)).toEqual([
      180, 140, 80, 80,
    ]);
  });

  it("stop cancels queued work and sends interrupt after the active chunk", async () => {
    const harness = createHarness();
    await harness.core.connect();
    harness.usb.writes = [];
    const gate = deferred();
    harness.usb.writeImpl = (data) =>
      data === "\r\x03" ? gate.promise : Promise.resolve();

    const run = harness.core.run("print(1)");
    const runRejection = expect(run).rejects.toMatchObject({
      name: "AbortError",
    });
    const queued = harness.core.write("queued");
    const queuedRejection = expect(queued).rejects.toMatchObject({
      name: "AbortError",
    });
    const stop = harness.core.stop();

    expect(harness.usb.writes).toEqual(["\r\x03"]);
    gate.resolve();
    await Promise.all([runRejection, queuedRejection, stop]);
    expect(harness.usb.writes).toEqual(["\r\x03", "\x03"]);
  });

  it("USB reset cancels queued work before software reset", async () => {
    const harness = createHarness();
    await harness.core.connect();
    const gate = deferred();
    harness.usb.writeImpl = (data) =>
      data === "active" ? gate.promise : Promise.resolve();

    const active = harness.core.write("active");
    const activeRejection = expect(active).rejects.toMatchObject({
      name: "AbortError",
    });
    const queued = harness.core.write("queued");
    const queuedRejection = expect(queued).rejects.toMatchObject({
      name: "AbortError",
    });
    const reset = harness.core.reset();

    expect(harness.usb.resetCalls).toBe(0);
    gate.resolve();
    await Promise.all([activeRejection, queuedRejection, reset]);
    expect(harness.usb.writes).toEqual(["active"]);
    expect(harness.usb.resetCalls).toBe(1);
  });

  it("Bluetooth reset sends interrupt then soft reset", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    await harness.core.reset();
    expect(joinedBytes(harness.bluetooth.writes)).toEqual(
      encodeUtf8("\x03\x04"),
    );
    expect(harness.delays).toEqual([120]);
  });

  it("rejects REPL controls while disconnected", async () => {
    const { core } = createHarness();
    await expect(core.run("print(1)")).rejects.toThrow(
      "Connect a micro:bit first.",
    );
    await expect(core.stop()).rejects.toThrow("Connect a micro:bit first.");
    await expect(core.reset()).rejects.toThrow("Connect a micro:bit first.");
    await expect(core.flash("print(1)", vi.fn())).rejects.toThrow(
      "Connect a micro:bit first.",
    );
  });
});

describe("disconnect and status cleanup", () => {
  it("disconnect cancels queued writes and queued stop", async () => {
    const harness = createHarness();
    await harness.core.connect();
    const gate = deferred();
    harness.usb.writeImpl = (data) =>
      data === "active" ? gate.promise : Promise.resolve();

    const active = harness.core.write("active");
    const activeRejection = expect(active).rejects.toMatchObject({
      name: "AbortError",
    });
    const queued = harness.core.write("queued");
    const queuedRejection = expect(queued).rejects.toMatchObject({
      name: "AbortError",
    });
    const stop = harness.core.stop();
    const stopRejection = expect(stop).rejects.toMatchObject({
      name: "AbortError",
    });

    await harness.core.disconnect();
    gate.resolve();
    await Promise.all([activeRejection, queuedRejection, stopRejection]);
    expect(harness.usb.disconnectCalls).toBe(1);
    expect(harness.usb.writes).toEqual(["active"]);
    expect(harness.core.boardVersion).toBeUndefined();
  });

  it("unexpected disconnect status cancels queued work and clears board", async () => {
    const harness = createHarness();
    await harness.core.connect();
    const gate = deferred();
    harness.usb.writeImpl = (data) =>
      data === "active" ? gate.promise : Promise.resolve();

    const active = harness.core.write("active");
    const activeRejection = expect(active).rejects.toMatchObject({
      name: "AbortError",
    });
    const queued = harness.core.write("queued");
    const queuedRejection = expect(queued).rejects.toMatchObject({
      name: "AbortError",
    });

    harness.usb.emitStatus("Disconnected");
    gate.resolve();
    await Promise.all([activeRejection, queuedRejection]);
    expect(harness.core.connected).toBe(false);
    expect(harness.core.boardVersion).toBeUndefined();
    expect(harness.events.onStatus).toHaveBeenLastCalledWith(
      "Disconnected",
      false,
      "usb",
      undefined,
    );
  });

  it("forwards intermediate status changes", () => {
    const harness = createHarness();
    harness.usb.emitStatus("Connecting");
    expect(harness.events.onStatus).toHaveBeenCalledWith(
      "Connecting",
      false,
      "usb",
      undefined,
    );
    harness.usb.emitStatus("NoAuthorizedDevice");
    expect(harness.events.onStatus).toHaveBeenLastCalledWith(
      "NoAuthorizedDevice",
      false,
      "usb",
      undefined,
    );
  });
});

describe("Send flashing", () => {
  it("flashes normalized main.py with progress and options", async () => {
    const harness = createHarness();
    await harness.core.connect();
    const progress = vi.fn();

    await harness.core.flash("print('σ')\r\n", progress);

    expect(harness.loadRuntimeHex).toHaveBeenCalledWith("V2");
    expect(harness.buildHex).toHaveBeenCalledWith("runtime-V2", "print('σ')\n");
    expect(harness.usb.flashedHex).toEqual(["runtime-V2\nprint('σ')\n"]);
    expect(progress).toHaveBeenCalledWith("Flashing", 0.5);
    expect(harness.usb.flashOptions[0]).toMatchObject({
      partial: true,
      minimumProgressIncrement: 0.01,
    });
  });

  it("caches runtime hex per board version", async () => {
    const harness = createHarness();
    await harness.core.connect();

    await harness.core.flash("print(1)", vi.fn());
    await harness.core.flash("print(2)", vi.fn());
    harness.usb.boardVersionValue = "V1";
    await harness.core.flash("print(3)", vi.fn());

    expect(harness.loadRuntimeHex.mock.calls).toEqual([["V2"], ["V1"]]);
    expect(harness.usb.flashedHex).toEqual([
      "runtime-V2\nprint(1)\n",
      "runtime-V2\nprint(2)\n",
      "runtime-V1\nprint(3)\n",
    ]);
  });

  it("evicts failed runtime loads so Send can retry", async () => {
    const harness = createHarness();
    await harness.core.connect();
    harness.loadRuntimeHex.mockRejectedValueOnce(new Error("offline"));

    await expect(harness.core.flash("print(1)", vi.fn())).rejects.toThrow(
      "offline",
    );
    await harness.core.flash("print(1)", vi.fn());
    expect(harness.loadRuntimeHex).toHaveBeenCalledTimes(2);
    expect(harness.usb.flashedHex).toEqual(["runtime-V2\nprint(1)\n"]);
  });

  it("handles synchronous runtime loader failure and async hex building", async () => {
    let attempts = 0;
    const harness = createHarness({
      loadRuntimeHex: (version) => {
        attempts += 1;
        if (attempts === 1) {
          throw new Error("sync failure");
        }
        return Promise.resolve("runtime-" + version);
      },
      buildHex: (runtime, main) => Promise.resolve(runtime + "\n" + main),
    });
    await harness.core.connect();

    await expect(harness.core.flash("print(1)", vi.fn())).rejects.toThrow(
      "sync failure",
    );
    await harness.core.flash("print(1)", vi.fn());
    expect(attempts).toBe(2);
    expect(harness.usb.flashedHex).toEqual(["runtime-V2\nprint(1)\n"]);
  });

  it("propagates hex build failure", async () => {
    const harness = createHarness();
    await harness.core.connect();
    harness.buildHex.mockImplementationOnce(() => {
      throw new Error("bad hex");
    });
    await expect(harness.core.flash("print(1)", vi.fn())).rejects.toThrow(
      "bad hex",
    );
  });

  it("waits for active write, cancels queued write, and blocks controls while sending", async () => {
    const harness = createHarness();
    await harness.core.connect();
    const writeGate = deferred();
    harness.usb.writeImpl = (data) =>
      data === "active" ? writeGate.promise : Promise.resolve();
    const flashGate = deferred();
    harness.usb.flashImpl = async (dataSource, options) => {
      const hex = await dataSource("V2");
      harness.usb.flashedHex.push(hex);
      options.progress("Flashing", 0.25);
      await flashGate.promise;
    };

    const active = harness.core.write("active");
    const activeRejection = expect(active).rejects.toMatchObject({
      name: "AbortError",
    });
    const queued = harness.core.write("queued");
    const queuedRejection = expect(queued).rejects.toMatchObject({
      name: "AbortError",
    });
    const flash = harness.core.flash("print(1)", vi.fn());

    expect(harness.usb.flashDataSources).toEqual([]);
    await expect(harness.core.write("during")).rejects.toThrow(
      "Wait for sending main.py to finish.",
    );
    await expect(harness.core.run("print(2)")).rejects.toThrow(
      "Wait for sending main.py to finish.",
    );
    await expect(harness.core.stop()).rejects.toThrow(
      "Wait for sending main.py to finish.",
    );
    await expect(harness.core.reset()).rejects.toThrow(
      "Wait for sending main.py to finish.",
    );
    await expect(harness.core.flash("print(2)", vi.fn())).rejects.toThrow(
      "Wait for sending main.py to finish.",
    );
    await expect(harness.core.disconnect()).rejects.toThrow(
      "Wait for sending main.py to finish before disconnecting.",
    );
    expect(() => harness.core.setTransport("bluetooth")).toThrow(
      "Disconnect before switching connection type.",
    );

    writeGate.resolve();
    await Promise.all([activeRejection, queuedRejection]);
    await vi.waitFor(() => {
      expect(harness.usb.flashDataSources).toHaveLength(1);
    });
    flashGate.resolve();
    await flash;
    expect(harness.usb.writes).toEqual(["active"]);
    expect(harness.usb.flashedHex).toEqual(["runtime-V2\nprint(1)\n"]);
  });

  it("flashes main.py over Bluetooth V2 without touching USB", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    const progress = vi.fn();
    expect(harness.core.canSend).toBe(true);

    await harness.core.flash("print('σ')\r\n", progress);

    expect(harness.loadRuntimeHex).toHaveBeenCalledWith("V2");
    expect(harness.buildHex).toHaveBeenCalledWith("runtime-V2", "print('σ')\n");
    expect(harness.bluetooth.flashedHex).toEqual(["runtime-V2\nprint('σ')\n"]);
    expect(harness.bluetooth.flashOptions[0]).toMatchObject({
      partial: true,
      minimumProgressIncrement: 0.01,
    });
    expect(progress).toHaveBeenCalledWith("PartialFlashing", 0.5);
    expect(harness.usb.flashDataSources).toEqual([]);
    expect(harness.core.snapshot).toEqual({
      transport: "bluetooth",
      status: "Disconnected",
      connected: false,
      boardVersion: undefined,
      canSend: false,
    });
  });

  it("rejects Bluetooth Send for V1 before flashing", async () => {
    const harness = createHarness();
    harness.bluetooth.boardVersionValue = "V1";
    await connectBluetooth(harness);
    expect(harness.core.canSend).toBe(false);

    await expect(harness.core.flash("print(1)", vi.fn())).rejects.toThrow(
      "Bluetooth Send needs a micro:bit V2 in pairing mode. Send over USB for V1.",
    );
    expect(harness.bluetooth.flashDataSources).toEqual([]);
    expect(harness.usb.flashDataSources).toEqual([]);
    expect(harness.loadRuntimeHex).not.toHaveBeenCalled();
    expect(harness.core.connected).toBe(true);
  });

  it("refuses to build a V1 hex if Bluetooth reports V1 during Send", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    harness.bluetooth.flashImpl = async (dataSource) => {
      await dataSource("V1");
    };

    await expect(harness.core.flash("print(1)", vi.fn())).rejects.toThrow(
      "Bluetooth Send needs a micro:bit V2 in pairing mode. Send over USB for V1.",
    );
    expect(harness.loadRuntimeHex).not.toHaveBeenCalled();
    expect(harness.core.connected).toBe(false);
    expect(harness.core.boardVersion).toBeUndefined();
  });

  it("propagates Bluetooth flash failure and can reconnect", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    harness.bluetooth.flashImpl = () =>
      Promise.reject(new Error("runtime mismatch"));

    await expect(harness.core.flash("print(1)", vi.fn())).rejects.toThrow(
      "runtime mismatch",
    );
    expect(harness.core.connected).toBe(false);
    expect(harness.core.boardVersion).toBeUndefined();
    expect(harness.core.canSend).toBe(false);

    await harness.core.connect();
    expect(harness.bluetooth.connectCalls).toBe(2);
    expect(harness.core.canSend).toBe(true);
  });

  it("blocks controls while Bluetooth Send is in progress", async () => {
    const harness = createHarness();
    await connectBluetooth(harness);
    const gate = deferred();
    harness.bluetooth.flashImpl = async (dataSource, options) => {
      const hex = await dataSource("V2");
      harness.bluetooth.flashedHex.push(hex);
      options.progress("PartialFlashing", 0.25);
      await gate.promise;
    };

    const flash = harness.core.flash("print(1)", vi.fn());
    await vi.waitFor(() => {
      expect(harness.bluetooth.flashDataSources).toHaveLength(1);
    });
    await expect(harness.core.write("during")).rejects.toThrow(
      "Wait for sending main.py to finish.",
    );
    await expect(harness.core.flash("print(2)", vi.fn())).rejects.toThrow(
      "Wait for sending main.py to finish.",
    );
    await expect(harness.core.disconnect()).rejects.toThrow(
      "Wait for sending main.py to finish before disconnecting.",
    );
    expect(() => harness.core.setTransport("usb")).toThrow(
      "Disconnect before switching connection type.",
    );

    gate.resolve();
    await flash;
    expect(harness.bluetooth.flashedHex).toEqual(["runtime-V2\nprint(1)\n"]);
    expect(harness.core.connected).toBe(false);
  });
});
