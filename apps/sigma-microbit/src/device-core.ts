import {
  BLUETOOTH_UART_CHUNK_BYTES,
  BLUETOOTH_UART_PACING_MS,
  IncrementalUtf8Decoder,
  REPL_EXECUTE_PASTE,
  REPL_INTERRUPT,
  REPL_PASTE_MODE,
  REPL_SOFT_RESET,
  TransmissionCancelledError,
  USB_WRITE_CHUNK_BYTES,
  chunkUtf8,
  ensureTrailingNewline,
  normalizeCode,
} from "./transmission";

export type TransportKind = "usb" | "bluetooth";
export type BoardVersion = "V1" | "V2";

export interface StatusChange {
  status: string;
  previousStatus?: string;
}

export interface BackgroundError {
  error: unknown;
  event?: string;
}

export interface FlashOptionsLike {
  partial: boolean;
  progress: (stage: string, value?: number) => void;
  minimumProgressIncrement: number;
}

export interface UsbConnectionLike {
  readonly status: string;
  checkAvailability(): Promise<string>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getBoardVersion(): string;
  serialWrite(data: string): Promise<void>;
  softwareReset(): Promise<void>;
  flash(
    dataSource: (boardVersion: BoardVersion) => Promise<string>,
    options: FlashOptionsLike,
  ): Promise<void>;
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
}

export interface BluetoothConnectionLike {
  readonly status: string;
  checkAvailability(): Promise<string>;
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  getBoardVersion(): string;
  uartWrite(data: Uint8Array): Promise<void>;
  flash(
    dataSource: (boardVersion: BoardVersion) => Promise<string>,
    options: FlashOptionsLike,
  ): Promise<void>;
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
}

export interface DeviceEvents {
  onStatus: (
    status: string,
    connected: boolean,
    transport: TransportKind,
    boardVersion?: BoardVersion,
  ) => void;
  onSerial: (data: string, transport: TransportKind) => void;
  onSerialReset: (transport: TransportKind) => void;
  onError: (message: string, transport: TransportKind) => void;
}

export interface DeviceSnapshot {
  transport: TransportKind;
  status: string;
  connected: boolean;
  boardVersion?: BoardVersion;
  canSend: boolean;
}

export interface DeviceCoreDependencies {
  usb: UsbConnectionLike;
  bluetooth?: BluetoothConnectionLike;
  createBluetoothConnection?: () => BluetoothConnectionLike;
  events: DeviceEvents;
  loadRuntimeHex: (boardVersion: BoardVersion) => Promise<string>;
  buildHex: (runtimeHex: string, mainPy: string) => string | Promise<string>;
  delay?: (ms: number) => Promise<void>;
}

interface QueuedOperation {
  generation: number;
  cancellable: boolean;
  priority: boolean;
  cancelled: boolean;
  run: (checkpoint: () => void) => Promise<void>;
  resolve: () => void;
  reject: (error: unknown) => void;
}

const defaultDelay = (ms: number): Promise<void> =>
  new Promise((resolve) => globalThis.setTimeout(resolve, ms));

export class MicrobitDeviceCore {
  private readonly usb: UsbConnectionLike;
  private bluetooth?: BluetoothConnectionLike;
  private readonly events: DeviceEvents;
  private readonly delay: (ms: number) => Promise<void>;
  private readonly runtimeHex = new Map<BoardVersion, Promise<string>>();
  private readonly decoder = new IncrementalUtf8Decoder();
  private transportKind: TransportKind = "usb";
  private boardVersionValue?: BoardVersion;
  private queue: QueuedOperation[] = [];
  private activeOperation?: QueuedOperation;
  private draining = false;
  private generation = 0;
  private connecting = false;
  private connectPromise?: Promise<void>;
  private flashing = false;
  private idleWaiters: Array<() => void> = [];

  constructor(private readonly dependencies: DeviceCoreDependencies) {
    this.usb = dependencies.usb;
    this.events = dependencies.events;
    this.delay = dependencies.delay ?? defaultDelay;
    this.attachUsbListeners();
    if (dependencies.bluetooth) {
      this.bluetooth = dependencies.bluetooth;
      this.attachBluetoothListeners(this.bluetooth);
    }
  }

  get transport(): TransportKind {
    return this.transportKind;
  }

  get status(): string {
    return this.transportKind === "usb"
      ? this.usb.status
      : this.bluetooth?.status ?? "NoAuthorizedDevice";
  }

  get connected(): boolean {
    return this.status === "Connected";
  }

  get boardVersion(): BoardVersion | undefined {
    return this.boardVersionValue;
  }

  get canSend(): boolean {
    // Bluetooth Send is a V2 partial flash of the filesystem region.
    // It needs a connected V2 so the runtime can be verified first.
    return this.transportKind === "usb" || this.boardVersionValue === "V2";
  }

  get snapshot(): DeviceSnapshot {
    return {
      transport: this.transportKind,
      status: this.status,
      connected: this.connected,
      boardVersion: this.boardVersionValue,
      canSend: this.canSend,
    };
  }

  async availability(
    transport: TransportKind = this.transportKind,
  ): Promise<string> {
    const connection = transport === "usb" ? this.usb : this.resolveBluetooth();
    return connection.checkAvailability();
  }

  setTransport(transport: TransportKind): void {
    if (transport === this.transportKind) {
      return;
    }
    if (this.connected || this.connecting || this.flashing) {
      throw new Error("Disconnect before switching connection type.");
    }
    if (transport === "bluetooth") {
      this.resolveBluetooth();
    }
    this.cancelQueued(true);
    this.decoder.reset();
    this.boardVersionValue = undefined;
    this.transportKind = transport;
    this.emitStatus();
  }

  async connect(transport?: TransportKind): Promise<void> {
    if (transport && transport !== this.transportKind) {
      this.setTransport(transport);
    }
    if (this.connected) {
      return;
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }
    this.connecting = true;
    this.decoder.reset();
    const promise = (async () => {
      await this.activeConnection().connect();
      this.updateBoardVersion();
      this.emitStatus();
    })();
    this.connectPromise = promise;
    try {
      await promise;
    } finally {
      this.connecting = false;
      if (this.connectPromise === promise) {
        this.connectPromise = undefined;
      }
    }
  }

  async disconnect(): Promise<void> {
    if (this.flashing) {
      throw new Error(
        "Wait for sending main.py to finish before disconnecting.",
      );
    }
    if (this.connecting) {
      throw new Error("Wait for connection to finish before disconnecting.");
    }
    this.cancelQueued(true);
    this.flushDecoder();
    await this.activeConnection().disconnect();
    this.boardVersionValue = undefined;
    this.emitStatus();
  }

  async write(data: string): Promise<void> {
    this.assertWritable();
    return this.enqueueOperation((checkpoint) =>
      this.writeTextNow(data, checkpoint),
    );
  }

  async run(code: string): Promise<void> {
    this.assertWritable();
    const normalized = ensureTrailingNewline(normalizeCode(code));
    return this.enqueueOperation(async (checkpoint) => {
      await this.writeTextNow("\r" + REPL_INTERRUPT, checkpoint);
      await this.delay(180);
      checkpoint();
      await this.writeTextNow(REPL_INTERRUPT, checkpoint);
      await this.delay(140);
      checkpoint();
      await this.writeTextNow(REPL_PASTE_MODE, checkpoint);
      await this.delay(80);
      checkpoint();
      await this.writeTextNow(normalized, checkpoint);
      await this.delay(80);
      checkpoint();
      await this.writeTextNow(REPL_EXECUTE_PASTE, checkpoint);
    });
  }

  async stop(): Promise<void> {
    this.assertWritable();
    this.cancelQueued();
    return this.enqueueOperation(
      (checkpoint) => this.writeTextNow(REPL_INTERRUPT, checkpoint),
      { cancellable: false, priority: true },
    );
  }

  async reset(): Promise<void> {
    this.assertWritable();
    this.cancelQueued();
    return this.enqueueOperation(
      async (checkpoint) => {
        if (this.transportKind === "usb") {
          checkpoint();
          await this.usb.softwareReset();
          checkpoint();
          return;
        }
        await this.writeTextNow(REPL_INTERRUPT, checkpoint);
        await this.delay(120);
        checkpoint();
        await this.writeTextNow(REPL_SOFT_RESET, checkpoint);
      },
      { priority: true },
    );
  }

  async flash<TStage extends string>(
    code: string,
    onProgress: (stage: TStage, value?: number) => void,
  ): Promise<void> {
    this.assertConnected();
    this.assertNotFlashing();
    const transport = this.transportKind;
    const bluetoothV2Message =
      "Bluetooth Send needs a micro:bit V2 in pairing mode. " +
      "Send over USB for V1.";
    if (transport === "bluetooth" && this.boardVersionValue !== "V2") {
      throw new Error(bluetoothV2Message);
    }
    this.flashing = true;
    try {
      this.cancelQueued();
      await this.waitForIdle();
      this.assertConnected();
      const mainPy = ensureTrailingNewline(normalizeCode(code));
      const connection =
        transport === "usb" ? this.usb : this.resolveBluetooth();
      await connection.flash(
        async (boardVersion) => {
          if (transport === "bluetooth" && boardVersion !== "V2") {
            throw new Error(bluetoothV2Message);
          }
          const runtimeHex = await this.loadRuntimeHexCached(boardVersion);
          return this.dependencies.buildHex(runtimeHex, mainPy);
        },
        {
          partial: true,
          progress: onProgress as (stage: string, value?: number) => void,
          minimumProgressIncrement: 0.01,
        },
      );
    } finally {
      this.flashing = false;
      if (transport === "bluetooth") {
        // Flashing reboots the application processor and drops the
        // Bluetooth connection, whether it succeeds or fails.
        this.boardVersionValue = undefined;
      }
      this.emitStatus();
    }
  }

  private activeConnection(): UsbConnectionLike | BluetoothConnectionLike {
    return this.transportKind === "usb" ? this.usb : this.resolveBluetooth();
  }

  private resolveBluetooth(): BluetoothConnectionLike {
    if (this.bluetooth) {
      return this.bluetooth;
    }
    const create = this.dependencies.createBluetoothConnection;
    if (!create) {
      throw new Error("Bluetooth is not available in this browser.");
    }
    this.bluetooth = create();
    this.attachBluetoothListeners(this.bluetooth);
    return this.bluetooth;
  }

  private attachUsbListeners(): void {
    this.usb.addEventListener("status", (change) => {
      this.handleStatus("usb", change);
    });
    this.usb.addEventListener("serialdata", (data) => {
      if (this.transportKind === "usb") {
        this.events.onSerial(data.data, "usb");
      }
    });
    this.usb.addEventListener("serialreset", () => {
      if (this.transportKind === "usb") {
        this.decoder.reset();
        this.events.onSerialReset("usb");
      }
    });
    this.usb.addEventListener("backgrounderror", (data) => {
      this.handleError("usb", data.error);
    });
  }

  private attachBluetoothListeners(connection: BluetoothConnectionLike): void {
    connection.addEventListener("status", (change) => {
      this.handleStatus("bluetooth", change);
    });
    connection.addEventListener("uartdata", (data) => {
      if (this.transportKind !== "bluetooth") {
        return;
      }
      const text = this.decoder.decode(data.value);
      if (text) {
        this.events.onSerial(text, "bluetooth");
      }
    });
    connection.addEventListener("backgrounderror", (data) => {
      this.handleError("bluetooth", data.error);
    });
  }

  private handleStatus(transport: TransportKind, change: StatusChange): void {
    if (transport !== this.transportKind) {
      return;
    }
    if (change.status === "Connected") {
      this.updateBoardVersion();
    } else if (
      change.status === "Disconnected" ||
      change.status === "NoAuthorizedDevice"
    ) {
      this.cancelQueued(true);
      this.flushDecoder();
      this.boardVersionValue = undefined;
    }
    this.events.onStatus(
      change.status,
      change.status === "Connected",
      transport,
      this.boardVersionValue,
    );
  }

  private handleError(transport: TransportKind, error: unknown): void {
    if (transport !== this.transportKind) {
      return;
    }
    this.events.onError(
      error instanceof Error ? error.message : String(error),
      transport,
    );
  }

  private updateBoardVersion(): void {
    try {
      const version = this.activeConnection().getBoardVersion();
      this.boardVersionValue =
        version === "V1" || version === "V2" ? version : undefined;
    } catch {
      this.boardVersionValue = undefined;
    }
  }

  private emitStatus(): void {
    this.events.onStatus(
      this.status,
      this.connected,
      this.transportKind,
      this.boardVersionValue,
    );
  }

  private flushDecoder(): void {
    const text = this.decoder.flush();
    if (text) {
      this.events.onSerial(text, this.transportKind);
    }
  }

  private assertConnected(): void {
    if (!this.connected) {
      throw new Error("Connect a micro:bit first.");
    }
  }

  private assertNotFlashing(): void {
    if (this.flashing) {
      throw new Error("Wait for sending main.py to finish.");
    }
  }

  private assertWritable(): void {
    this.assertConnected();
    this.assertNotFlashing();
  }

  private enqueueOperation(
    run: (checkpoint: () => void) => Promise<void>,
    options: { cancellable?: boolean; priority?: boolean } = {},
  ): Promise<void> {
    return new Promise<void>((resolve, reject) => {
      const operation: QueuedOperation = {
        generation: this.generation,
        cancellable: options.cancellable ?? true,
        priority: options.priority ?? false,
        cancelled: false,
        run,
        resolve,
        reject,
      };
      if (operation.priority) {
        const index = this.queue.findIndex((queued) => !queued.priority);
        if (index === -1) {
          this.queue.push(operation);
        } else {
          this.queue.splice(index, 0, operation);
        }
      } else {
        this.queue.push(operation);
      }
      void this.drainQueue();
    });
  }

  private async drainQueue(): Promise<void> {
    if (this.draining) {
      return;
    }
    this.draining = true;
    try {
      while (this.queue.length > 0) {
        const operation = this.queue.shift() as QueuedOperation;
        if (operation.cancelled) {
          continue;
        }
        this.activeOperation = operation;
        const checkpoint = () => {
          if (
            operation.cancellable &&
            operation.generation !== this.generation
          ) {
            throw new TransmissionCancelledError();
          }
        };
        try {
          await operation.run(checkpoint);
          operation.resolve();
        } catch (error) {
          operation.reject(error);
        } finally {
          this.activeOperation = undefined;
        }
      }
    } finally {
      this.draining = false;
      this.notifyIdleWaiters();
    }
  }

  private cancelQueued(includeNonCancellable = false): void {
    this.generation += 1;
    const remaining: QueuedOperation[] = [];
    for (const operation of this.queue) {
      if (operation.cancellable || includeNonCancellable) {
        operation.cancelled = true;
        operation.reject(new TransmissionCancelledError());
      } else {
        remaining.push(operation);
      }
    }
    this.queue = remaining;
    this.notifyIdleWaiters();
  }

  private waitForIdle(): Promise<void> {
    if (!this.activeOperation && this.queue.length === 0) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.idleWaiters.push(resolve);
    });
  }

  private notifyIdleWaiters(): void {
    if (this.activeOperation || this.queue.length > 0) {
      return;
    }
    const waiters = this.idleWaiters;
    this.idleWaiters = [];
    for (const resolve of waiters) {
      resolve();
    }
  }

  private async writeTextNow(
    data: string,
    checkpoint: () => void,
  ): Promise<void> {
    const chunkSize =
      this.transportKind === "usb"
        ? USB_WRITE_CHUNK_BYTES
        : BLUETOOTH_UART_CHUNK_BYTES;
    const chunks = chunkUtf8(data, chunkSize);
    for (let index = 0; index < chunks.length; index += 1) {
      checkpoint();
      this.assertConnected();
      const chunk = chunks[index];
      if (this.transportKind === "usb") {
        await this.usb.serialWrite(new TextDecoder().decode(chunk));
      } else {
        await this.resolveBluetooth().uartWrite(chunk);
        if (index < chunks.length - 1) {
          await this.delay(BLUETOOTH_UART_PACING_MS);
        }
      }
      checkpoint();
    }
  }

  private loadRuntimeHexCached(boardVersion: BoardVersion): Promise<string> {
    let cached = this.runtimeHex.get(boardVersion);
    if (!cached) {
      try {
        cached = Promise.resolve(
          this.dependencies.loadRuntimeHex(boardVersion),
        );
      } catch (error) {
        cached = Promise.reject(
          error instanceof Error ? error : new Error(String(error)),
        );
      }
      this.runtimeHex.set(boardVersion, cached);
      cached.catch(() => {
        if (this.runtimeHex.get(boardVersion) === cached) {
          this.runtimeHex.delete(boardVersion);
        }
      });
    }
    return cached;
  }
}
