# σ micro:bit notes

## Bluetooth communication and Send

- The studio lets the user choose USB or Bluetooth explicitly and
  shows the active transport, board version when known, and connection
  status.
- Bluetooth terminal and REPL communication uses the UART service
  exposed by the running firmware.
- Bluetooth Send is implemented for micro:bit V2 as a partial flash
  of the MicroPython filesystem region. The V2 must be in pairing
  mode: hold A + B, tap reset, and release when the pattern appears.
- Bluetooth Send first verifies that the running MicroPython runtime
  matches the bundled runtime. On mismatch it refuses with a clear
  message instead of attempting a full firmware update from the
  browser. USB remains the full-flash and recovery path.
- Flashing reboots the application processor and drops the Bluetooth
  connection, so reconnect after Send to use the terminal.
- Automated tests cover the transmission queues, fake USB and
  Bluetooth transports, MicroPython layout parsing, and partial-flash
  packet flow. They do not replace a physical-device test.

## Pending physical tests

- Real-device USB connect, serial terminal, Send, reset, and reconnect
  behavior still need testing with a physical micro:bit. Testing was
  deferred on 2026-12-23 because the USB to USB-C adapter was
  unavailable.
- Real-device Bluetooth connect, terminal, REPL, Send, restart, and
  reconnect behavior still need testing with a physical micro:bit V2,
  including a unit whose running MicroPython does not match the
  bundled runtime.
- Do not describe either hardware path as verified until these tests
  pass.
