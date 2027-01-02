![σ micro:bit banner](docs/assets/sigma-microbit-banner.webp)

<h1 align="center">σ micro:bit</h1>

<p align="center">
  <strong>Write MicroPython in the browser. Test it in an emulator.
  Send it to a real micro:bit over USB or Bluetooth.</strong>
</p>

<p align="center">
  <a href="https://github.com/EricEisaman/sigma-microbit/actions/workflows/build.yml"><img alt="build" src="https://github.com/EricEisaman/sigma-microbit/actions/workflows/build.yml/badge.svg?branch=feat%2Fsigma-microbit-studio" /></a>
  <a href="LICENSE.md"><img alt="license MIT" src="https://img.shields.io/badge/license-MIT-312e81.svg" /></a>
  <a href="apps/sigma-microbit"><img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178c6.svg?logo=typescript&amp;logoColor=white" /></a>
  <img alt="Web Bluetooth" src="https://img.shields.io/badge/Web%20Bluetooth-Send-4f46e5.svg?logo=bluetooth&amp;logoColor=white" />
  <img alt="WebUSB" src="https://img.shields.io/badge/WebUSB-Flash-7c3aed.svg" />
  <img alt="micro:bit V2" src="https://img.shields.io/badge/micro%3Abit-V2%20partial%20flash-0891b2.svg" />
  <img alt="tests" src="https://img.shields.io/badge/tests-82%20passing-16a34a.svg" />
  <img alt="Node" src="https://img.shields.io/badge/Node-%3E%3D24-339933.svg?logo=node.js&amp;logoColor=white" />
</p>

<p align="center">
  <a href="#novel-groundbreaking-functionality">Novel functionality</a> ·
  <a href="#how-bluetooth-send-works">Bluetooth Send</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#the-studio">Studio</a> ·
  <a href="#library-usage">Library</a> ·
  <a href="#development-and-verification">Development</a> ·
  <a href="#limitations">Limitations</a>
</p>

σ micro:bit is a browser MicroPython studio built on a fork of the
[Micro:bit Educational Foundation connection library](https://github.com/microbit-foundation/microbit-connection).
Upstream web support could connect over Bluetooth but could not flash
over Bluetooth from the browser. This fork closes that gap: a
micro:bit V2 can receive new `main.py` code over Web Bluetooth, while
USB remains available for V1, V2, full flashing, and recovery.

That matters when the micro:bit is not on your desk. A deployed unit
outside the classroom, in a weather station, in a robot, or sealed in
a project enclosure should not have to be retrieved just to change
its program. σ micro:bit is designed so the update travels to the
device instead.

## Novel, groundbreaking functionality

### 1. Send over Bluetooth, straight from the browser

The headline breakthrough is **Bluetooth Send for micro:bit V2**. The
studio performs a partial flash of only the MicroPython filesystem
region, `0x6d000` to `0x73000` (24 KiB), instead of rewriting the
whole firmware. Erased blocks are skipped, and a batch is
retransmitted when the device asks for it. The result is a small,
fast, targeted update: your code changes, the runtime stays put.

### 2. A runtime identity gate, not a leap of faith

Partial flashing is only safe when the code layout on the device
matches the layout the sender expects. Before writing a single byte,
Bluetooth Send verifies the running MicroPython runtime against the
bundled runtime:

- bundled runtime: `micro:bit v2.1.2+0697c6d on 2023-10-30; MicroPython v1.18 on 2023-10-30`
- runtime hash: `E627040600000000`
- filesystem region: `0x6d000` to `0x73000`, length `0x6000`
- layout header: `0x67ff0`

On mismatch, Send refuses with a clear `firmware-mismatch` error. It
never silently falls back to a full firmware update from the browser,
and it never writes flash it cannot account for. USB is the explicit
full-flash and recovery path.

### 3. One studio, two explicit transports

USB and Bluetooth are first-class, user-selected transports, not a
hidden fallback chain. The studio shows the active transport, the
board version when known, and the connection status, and it enables
Bluetooth Send only when a connected V2 can actually accept it. A V1
over Bluetooth still gets terminal and REPL access, with honest
guidance that Send needs USB.

### 4. A live terminal and REPL on both transports

The terminal is not an afterthought. Over USB it speaks serial to the
interface chip; over Bluetooth it speaks to the UART service exposed
by the running firmware. **Run device** executes the current code in
the REPL without flashing, Ctrl+C interrupts a running program, and
the same terminal can target the emulator or the physical device.

Underneath, a dedicated transmission layer keeps that conversation
reliable: UTF-8 aware, byte-budget chunking (128 byte USB writes,
20 byte Bluetooth UART writes with 8 ms pacing), an incremental
decoder for split multi-byte characters, and cancellation when a
transfer is abandoned. UART payloads are read with correct
`DataView` byte offsets, so a view into a larger buffer can never
leak neighbouring bytes into your program output.

### 5. Editor, emulator, snippets, and projects in one workspace

- **Editor**: CodeMirror with Python syntax highlighting and
  micro:bit-aware autocomplete for `main.py`.
- **Emulator**: press play on the Emulator Board to run, with
  stop, reset, and mute controls and adjustable sensor inputs,
  before anything touches hardware.
- **Snippets**: insertable Python for Basic, Input, Music, LED,
  Radio, Loops, Logic, Variables, Math, Text, Images, Pins, Serial,
  Functions, and Lists. Missing imports are added with the usage
  block, without duplicating imports already present.
- **Projects**: named projects autosave to browser local storage,
  with new, duplicate, delete, and download.
- **Panels**: emulator, editor, and terminal each go fullscreen.

### 6. A device core built to be tested without hardware

USB and Bluetooth connections are injected into a transport-agnostic
device core, so the exact code that drives a real micro:bit also
runs against fake USB and Bluetooth transports in tests. The suite
covers transmission queues, status and error forwarding,
MicroPython layout parsing, partial-flash packet flow, batch
retransmission, mismatched-runtime refusal, and missing-service
pairing guidance: 62 studio tests and 20 library tests.

## How Bluetooth Send works

1. Put the micro:bit V2 in pairing mode: hold **A + B**, tap reset,
   and release when the pattern appears.
2. In the studio, choose **Bluetooth** and connect. The partial
   flashing and Nordic Secure DFU services are requested up front, so
   the browser permission covers the whole Send flow.
3. Press **Send**. The studio verifies the running MicroPython
   runtime identity before writing anything.
4. Only the MicroPython filesystem region is written, skipping erased
   blocks and retransmitting any batch the device requests again.
5. The application processor reboots into your new `main.py`.

> [!IMPORTANT]
> Flashing reboots the application processor, so the Bluetooth
> connection drops after Send. Reconnect to use the terminal and
> REPL. If the runtime does not match, Send refuses and writes
> nothing; use USB to install the bundled MicroPython first.

## Platform support

| Capability             | USB (WebUSB) | Bluetooth (Web Bluetooth) |
| ---------------------- | ------------ | ------------------------- |
| Connect                | V1 and V2    | V1 and V2                 |
| Terminal and REPL      | Yes          | Yes, via UART service     |
| Send `main.py`         | V1 and V2    | V2 partial flash          |
| Full firmware flash    | Yes          | No, by design             |
| Recovery path          | Yes          | Use USB                   |
| Native iOS and Android | Library only | Library via Capacitor     |

## Quick start

Prerequisites: Node.js 24 or newer, npm 11.18 or newer, and a
Chromium-based browser with WebUSB and Web Bluetooth. Device access
requires a secure context, so use `localhost` or HTTPS.

```bash
npm ci
npm run dev:sigma-microbit
```

Open <http://localhost:5173>, write Python, run it in the emulator,
then choose **USB** or **Bluetooth**, connect, and press **Send**.

For a first Bluetooth Send, install the bundled MicroPython over USB
once, then put the V2 in pairing mode (hold **A + B**, tap reset,
release when the pattern appears) and connect over Bluetooth. After
that, code updates travel over the air and USB becomes the recovery
path instead of the routine.

### Keyboard shortcuts

| Shortcut             | Action                    |
| -------------------- | ------------------------- |
| Ctrl + Enter         | Run in emulator           |
| Ctrl + Shift + Enter | Run in device REPL        |
| Ctrl + Shift + S     | Send to micro:bit         |
| Ctrl + S             | Download project          |
| Ctrl + C in terminal | Interrupt running program |

## Library usage

This repository is also the connection library the studio is built
on, forked from
[`@microbit/microbit-connection`](https://www.npmjs.com/package/@microbit/microbit-connection).
Entrypoints are split for tree-shaking:

| Import path                                   | Contents                                                    |
| --------------------------------------------- | ----------------------------------------------------------- |
| `@microbit/microbit-connection`               | Shared types and events, including `DeviceError`            |
| `@microbit/microbit-connection/bluetooth`     | `createBluetoothConnection` and Bluetooth types             |
| `@microbit/microbit-connection/usb`           | `createUSBConnection` and USB types                         |
| `@microbit/microbit-connection/universal-hex` | `createUniversalHexFlashDataSource` for V1 and V2 hex files |
| `@microbit/microbit-connection/radio-bridge`  | Experimental radio bridge connection via USB                |

Flash over USB with a universal hex:

```ts
import { createUSBConnection } from "@microbit/microbit-connection/usb";
import { createUniversalHexFlashDataSource } from "@microbit/microbit-connection/universal-hex";

const usb = createUSBConnection();
await usb.connect();

await usb.flash(createUniversalHexFlashDataSource(universalHexString), {
  partial: true,
  progress: (stage, percentage) => {
    console.log(stage, percentage);
  },
});
```

Connect over Bluetooth:

```ts
import { createBluetoothConnection } from "@microbit/microbit-connection/bluetooth";

const bluetooth = createBluetoothConnection();
await bluetooth.connect();

console.log("Connection status: ", bluetooth.status); // "Connected"
```

Two behaviours are worth knowing before you build on the library:

- **Post-flash state differs by transport.** USB talks to the
  interface chip, so it stays connected and serial is reinitialised.
  Bluetooth talks to the application processor, which reboots after
  flashing, so the connection ends `Disconnected` and callers must
  reconnect.
- **Errors are typed.** Device methods throw `DeviceError` with a
  machine-readable `code`, including `not-connected` and, new in this
  fork, `firmware-mismatch` when a Bluetooth partial flash is refused
  because the running runtime does not match the expected layout.

```ts
import { DeviceError } from "@microbit/microbit-connection";

try {
  await bluetooth.flash(dataSource, { partial: true, progress });
} catch (e) {
  if (e instanceof DeviceError && e.code === "firmware-mismatch") {
    console.log("Install the matching MicroPython over USB first.");
  }
}
```

## Repository map

```text
apps/
  sigma-microbit/          σ micro:bit studio (editor, emulator, terminal)
    src/device-core.ts     transport-agnostic USB and Bluetooth device core
    src/transmission.ts    UTF-8 chunking, pacing, and REPL primitives
    tests/                 studio unit tests with fake transports
  demo/                    upstream demo app with Capacitor support
  hardware-test/           upstream human-in-the-loop USB test runner
packages/
  microbit-connection/     connection library (USB, Bluetooth, flashing)
    src/bluetooth/flashing/
      flashing-micropython.ts   MicroPython layout and runtime identity
      flashing-partial.ts       partial-flash packet flow
docs/
  assets/                  README banner and media
  agents/                  agent workflow and domain docs
  specs/                   global spec and feature specs
  adr/                     architecture decision records
hex-files/                 bundled MicroPython hex files for V1 and V2
```

## Development and verification

```bash
npm ci

# Studio
npm run dev:sigma-microbit
npm run test --workspace sigma-microbit-studio
npm run typecheck --workspace sigma-microbit-studio
npm run build --workspace sigma-microbit-studio

# Library
npm run build:lib
npm test

# Whole repository
npm run format:check
npm run lint
npm run typecheck
```

Automated verification on 2026-12-23: Prettier, ESLint with zero
warnings, TypeScript typecheck, 62 studio tests, 20 library tests,
and the production studio build all pass.

> [!WARNING]
> Physical-device verification is still pending. Real USB and
> Bluetooth connect, terminal, REPL, Send, restart, and reconnect
> behaviour, including a V2 whose running MicroPython does not match
> the bundled runtime, must be tested on hardware before either path
> is described as verified. See
> [apps/sigma-microbit/NOTES.md](apps/sigma-microbit/NOTES.md).

## Limitations

- **Bluetooth Send is V2 only.** V1 gets Bluetooth terminal and REPL;
  Send on V1 needs USB.
- **The runtime must match.** Bluetooth Send updates `main.py` only
  when the running MicroPython matches the bundled runtime. Anything
  else is refused, never forced.
- **Pairing mode is required** for Bluetooth Send, so the partial
  flashing service is exposed: hold **A + B**, tap reset, release
  when the pattern appears.
- **Reconnect after Send.** Flashing reboots the application
  processor and drops the Bluetooth connection.
- **Browser support** follows WebUSB and Web Bluetooth: a
  Chromium-based browser in a secure context.
- **The emulator** loads from the micro:bit Python simulator service
  and needs an internet connection.

## Upstream and attribution

σ micro:bit is a fork of
[microbit-foundation/microbit-connection](https://github.com/microbit-foundation/microbit-connection),
the library behind the micro:bit Python Editor and CreateAI. The
studio, Bluetooth Send, runtime identity gate, transmission layer,
and device core are new in this fork. Upstream documentation lives
at <https://microbit-foundation.github.io/microbit-connection/>.

## License

MIT, as upstream. See [LICENSE.md](LICENSE.md).

The micro:bit code of conduct applies to participation in this
project: <https://microbit.org/safeguarding/>

<p align="center">
  <strong>σ</strong> · write it here, run it out there
</p>
