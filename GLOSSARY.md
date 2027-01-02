# Sigma Microbit Studio

The σ micro:bit **Studio** in `apps/sigma-microbit` is the current
agentic-program context. It covers writing MicroPython, running it in
the **Emulator** or on a micro:bit, and using the **Terminal**.

## Language

### Studio surface

**Studio**:
Browser app for editing a **Project**, inserting a **Snippet**, running
code in the **Emulator**, and sending code to a micro:bit.
_Avoid_: IDE, demo app, editor app

**Project**:
Named MicroPython code record with identity and created/updated times,
autosaved in local storage as part of the **Project Store**.
_Avoid_: file, sketch, document

**Project Store**:
Persisted collection of **Project** records plus the **Active Project**
identity.
_Avoid_: workspace, database, file list

**Active Project**:
The **Project** currently loaded in the editor and used by **Send** and
**Run Device**.
_Avoid_: current file, open document

**Snippet**:
Labeled insertable MicroPython fragment, optionally inline, grouped in a
**Snippet Category**. Insertion adds missing imports with the usage
block and does not duplicate imports already present.
_Avoid_: template, example, block

**Snippet Category**:
Named, colored, icon-labeled group of **Snippet** entries in the
**Studio** snippet panel.
_Avoid_: folder, library, palette

**Music Category**:
**Snippet Category** for MicroPython playback: **Melody**, **Tone**,
**Sound Effect**, **Tempo**, **Volume**, **Speaker**, **Sound Pin**.
_Avoid_: Audio category, Sound category, Songs

**Melody**:
Built-in or composed sequence played through `music.play`, such as
`music.NYAN` in the play melody **Snippet**.
_Avoid_: song, tune, track

**Tone**:
Single pitched sound played with `music.pitch` for a frequency and
duration.
_Avoid_: beep

**Tempo**:
Playback speed for **Melody** timing, set in beats per minute with
`music.set_tempo`.
_Avoid_: speed, playback rate

**Sound Level**:
Microphone input reading from `microphone.sound_level`, grouped under
Input rather than the **Music Category**.
_Avoid_: volume, loudness, audio level

**Sound Effect**:
Built-in or composed expressive sound played through `audio.play`,
distinct from **Melody** and **Tone**.
_Avoid_: beep, jingle, sound expression

**Speaker**:
Built-in V2 sound output controlled by `speaker.on` and
`speaker.off`, distinct from **Emulator Mute**.
_Avoid_: buzzer, volume, mute

**Volume**:
V2 output loudness setting from 0 to 255, set with `set_volume`,
distinct from **Sound Level** input.
_Avoid_: loudness, sound level, mute

**Sound Pin**:
Selected P0, P1, or P2 edge pin carrying playback output, passed
as the `pin` argument in generated code.
_Avoid_: pitch pin, pin output

**Loud Event**:
Microphone transition from quiet to loud when **Sound Level**
crosses **Loud Threshold** upward.
_Avoid_: loud sound handler, clap event

**Quiet Event**:
Microphone transition from loud to quiet when **Sound Level**
crosses **Quiet Threshold** downward.
_Avoid_: quiet sound handler, silence event

**Loud Threshold**:
**Sound Level** boundary for **Loud Event**, set with
`microphone.set_threshold` for `SoundEvent.LOUD`.
_Avoid_: sensitivity, trigger level

**Quiet Threshold**:
**Sound Level** boundary for **Quiet Event**, set with
`microphone.set_threshold` for `SoundEvent.QUIET`.
_Avoid_: sensitivity, trigger level

**Melody Editor**:
Guided **Studio** surface for composing a **Melody** note sequence
with preview before insert.
_Avoid_: melody maker, song editor

**Sound-Effect Editor**:
Guided **Studio** surface for composing a custom **Sound Effect**
with plain controls and preview before insert.
_Avoid_: sound expression editor, synth

**Emulator**:
Studio system that runs one **Emulator Board** now and a
**Dual Emulator** pair when **Radio Code** is tested.
_Avoid_: simulator, preview, virtual micro:bit

**Emulator Board**:
One simulated micro:bit instance inside the **Emulator**, with its own
display, inputs, sensors, serial stream, and sound. Its play button
starts the current code.
_Avoid_: virtual board, simulator instance, device

**Emulator Mute**:
Studio control that silences **Emulator** sound without stopping the
running code.
_Avoid_: volume, speaker off, stop music

**Terminal**:
Serial and REPL panel that exchanges text with the selected
**Terminal Target**.
_Avoid_: console, shell, output pane

**Terminal Target**:
Selection deciding whether **Terminal** input goes to the **Emulator**
or the connected micro:bit.
_Avoid_: channel, destination, focus

**Radio Category**:
**Snippet Category** for MicroPython `radio`: import radio, radio on,
set group, send string, and receive string.
_Avoid_: Wireless category, Bluetooth category

**Radio Code**:
**Project** code that imports or calls the MicroPython `radio` module,
signalling that a **Dual Emulator** is needed to test the exchange.
_Avoid_: radio blocks, wireless code

**Radio Group**:
Group number set with `radio.config(group=...)`; **Emulator Board**
instances exchange a **Radio Message** only when their groups match.
_Avoid_: channel, frequency, network

**Radio Message**:
Payload sent with `radio.send` and returned by `radio.receive` on the
**Receiving Board**; current **Radio Category** snippets use strings.
_Avoid_: packet, broadcast, transmission

**Radio Output**:
**Emulator** bridge event carrying a transmitted radio payload from a
**Sending Board**, routed by the **Studio** to the peer board.
_Avoid_: serial output, radio log

**Sending Board**:
**Emulator Board** role for the board whose code sends a
**Radio Message** in one exchange.
_Avoid_: transmitter, master, sender device

**Receiving Board**:
**Emulator Board** role for the board whose code receives a
**Radio Message** in one exchange.
_Avoid_: receiver, slave, listener

**Dual Emulator**:
Planned **Emulator** mode with two **Emulator Board** instances linked
for testing **Radio Code** between them.
_Avoid_: dual simulator, two-board mode, multiplayer

**Primary Emulator Board**:
First **Emulator Board** in a **Dual Emulator**, associated with the
**Active Project**.
_Avoid_: main board, host board, Board 1

**Peer Emulator Board**:
Second **Emulator Board** in a **Dual Emulator**, present so a
**Radio Message** has another endpoint.
_Avoid_: second simulator, clone, remote board

**Radio Link**:
**Studio** routing between **Emulator Board** instances that delivers
**Radio Output** as a **Radio Message** when groups match.
_Avoid_: radio pairing, connection, network

**Same-Code Pair**:
**Dual Emulator** arrangement where **Primary Emulator Board** and
**Peer Emulator Board** run the same **Active Project** code.
_Avoid_: clone mode, mirrored boards, automatic simulator

**Paired Projects**:
**Dual Emulator** arrangement where two different **Project** records
run side by side on the **Primary Emulator Board** and
**Peer Emulator Board**.
_Avoid_: Multi Editor, split workspace, two editors

**MakeCode Reference**:
Microsoft MakeCode behavior used as inspiration for **Studio**
interactions, especially **Snippet Category** design and
**Dual Emulator** radio testing.
_Avoid_: MakeCode clone, upstream spec, simulator terminology

### Device connection

**Transport**:
Explicitly selected USB or Bluetooth path between the **Studio** and a
physical micro:bit.
_Avoid_: connection type, channel, link

**Board Version**:
V1 or V2 identity of the connected micro:bit when known, used to decide
**Send** capability and **Bundled Runtime** selection.
_Avoid_: model, hardware revision, generation

**Device Core**:
**Studio** module coordinating **Transport** connections,
**Device Snapshot**, **Transmission Queue**, **Send**, and
**Run Device**.
_Avoid_: device manager, controller, connection service

**Device Snapshot**:
Current view of **Transport**, **Connection Status**, connected state,
**Board Version**, and whether **Send** is allowed.
_Avoid_: state object, status blob, device state

**Connection Status**:
Human-readable status text paired with connected state for the selected
**Transport**.
_Avoid_: health, state, connection state

**Pairing Mode**:
V2 Bluetooth state entered with the A+B and reset pattern shown by the
**Studio**, required for Bluetooth **Send**.
_Avoid_: Bluetooth mode, bootloader mode, pairing

**UART Service**:
Bluetooth service exposed by running firmware that carries **Terminal**
and REPL text over the Bluetooth **Transport**.
_Avoid_: serial service, Bluetooth serial, radio service

**Recovery Path**:
USB **Send** route used when Bluetooth **Pairing Mode** or
**Runtime Match** fails.
_Avoid_: fallback, backup path, rescue mode

**Fake Transport**:
Test double implementing the USB or Bluetooth connection interface used
by **Device Core**.
_Avoid_: mock device, stub board, simulated device

**Physical-Device Test**:
Manual verification with a real micro:bit; automated **Fake Transport**
tests do not substitute, and a hardware path is not verified until it
passes.
_Avoid_: hardware verified, manual smoke test, real-device check

### Sending and running

**Send**:
Action that flashes **Active Project** code as `main.py` to the
connected micro:bit over the selected **Transport**.
_Avoid_: upload, deploy, download

**Run Device**:
Action that executes **Active Project** code in the REPL without
flashing `main.py`.
_Avoid_: run, test on device, execute

**main.py**:
File name under which **Active Project** code is flashed by **Send**
and loaded by an **Emulator Board**.
_Avoid_: entry file, program file, script

**Partial Flash**:
**Send** update to the MicroPython filesystem region when
**Runtime Match** holds, used for Bluetooth V2.
_Avoid_: partial update, quick flash, incremental upload

**Full Flash**:
**Send** replacement of the firmware and runtime image, used as the USB
**Recovery Path**.
_Avoid_: reinstall, factory reset, firmware update

**Bundled Runtime**:
MicroPython hex shipped with the **Studio** for a **Board Version**,
combined with `main.py` during **Send**.
_Avoid_: firmware bundle, stock hex, runtime image

**Runtime Match**:
Condition where running MicroPython matches the **Bundled Runtime**,
allowing **Partial Flash**.
_Avoid_: compatible firmware, matching version

**Runtime Mismatch**:
Condition where running MicroPython differs from the
**Bundled Runtime**, so Bluetooth **Send** refuses rather than
attempting **Full Flash**.
_Avoid_: incompatible board, wrong firmware

**Transmission Queue**:
Ordered **Device Core** queue serializing cancellable and priority
device operations.
_Avoid_: job queue, pipeline, command queue

**Starter Code**:
Initial **Project** code used when no stored **Project Store** exists.
_Avoid_: sample code, template, default sketch
