# Audio, Sound, and Music Upgrades

Status: ready-for-agent. Parity matrix, glossary, and spec
agreement pass are complete.

Global spec: docs/specs/global.md
Branch: feature/audio-sound-music-upgrades

## Locked decisions

1. Full Studio capability upgrade, not Snippets only.
2. Capability parity with MakeCode Reference, plus end-to-end
   extras when possible, constrained to MicroPython code only.
3. Music Category is playback home. Input is microphone
   sensing.
4. Runtime parity plus Melody Editor and Sound-Effect Editor,
   phased in tickets.
5. Beginner-first guided editors. Starter content, preview
   before insert, plain labels, safe defaults, readable
   generated MicroPython, advanced controls collapsed.
6. Default loaded demo plays locked demo Melody once when the
   student presses play on the Emulator Board, in background.
7. V2-first hardware baseline with V1 graceful degradation.
8. Connected V1 detection guides student. Studio labels
   V2-only authoring actions and warns before Send or Run
   Device when code contains V2-only calls.
   Studio never silently rewrites code.
9. Parity inventory boundary is core Music playback, Input
   sound sensing, and Sound Pin output. Extensions out.
10. Repo spec doc is source of truth while GitHub issues are
    disabled.
11. docs/specs/global.md is agreement anchor. Feature spec and
    global spec must agree whenever either changes.
12. Parity matrix research order is MakeCode Reference first.
    Map each capability to MicroPython, Studio surface,
    Emulator Board, V2, V1 fallback, Physical-Device Test.
13. Gap policy is emulate plainly and label divergence.
    Studio is strict MVC and strict event driven, with
    no timeouts. Generated event checks belong in an
    explicit main loop pattern, never timeout polling.
    See [ADR 0001](../adr/0001-strict-mvc-event-driven-no-timeouts.md).
14. ADR pathway is active. Architecture decisions with
    cross-cutting consequences get an ADR linked from
    global and feature specs.
15. Parity matrix uses structured entry per capability with
    labeled fields. Emulator Board is audible and V2-like,
    with explicit V1 divergence guidance.
16. Emulator Board play button is the only Emulator Run surface.
    Studio sends code only in response to the board play request,
    so Emulator audio context is pre-created by that user event.
    Studio Stop, Reset, and Emulator Mute remain external controls.
17. Snippet insertion brings missing imports and the usage block.
    Imports already present are not duplicated, so a Music or
    audio Snippet works in code that lacks its import.

## Current evidence

- Music Category currently has five Snippet entries: import
  music, play Melody, play Tone, set Tempo, stop music.
- Sound Level currently has one Input Snippet entry.
- Emulator Board sound is delegated to external Emulator iframe.
  Studio sends Emulator Mute messages and allows autoplay.
- Editor completions include radio, but not music or microphone.
- starterCode in apps/sigma-microbit/src/main.ts is default
  loaded demo.
- BoardVersion detection already exists in Device Core.
- No prior audio spec existed. GitHub issues were disabled when
  this spec was created.

## Scope in

- Music Category Snippet entries, completions, pickers, editors
  for playback.
- Melody, Tone, Tempo, stop, rest, continuous tone, built-in
  Melody choices, custom Melody authoring when supported by
  MicroPython and Emulator Board behavior.
- Speaker, Volume, built-in Sound Effect choices, custom
  Sound Effect authoring when supported end to end.
- Input Sound Level, Loud Event, Quiet Event, Loud Threshold,
  Quiet Threshold authoring when supported end to end.
- Sound Pin choice for Melody, Tone, Sound Effect playback.
- Emulator Mute behavior and explicit unsupported states where
  Emulator Board behavior cannot support capability.
- V1 connected-device detection, labels, warnings, guided
  fixes.
- Default loaded demo Melody.
- Glossary terms for new domain concepts before spec is
  ready-for-agent.
- README, AGENTS, GLOSSARY, domain docs, global spec, feature
  spec, and ADR 0001 brought into agreement.

## Scope out

- Radio work.
- MakeCode blocks or JavaScript API compatibility.
- MakeCode extensions.
- Silent code rewriting for V1 fallback.
- Hardware verification claims without Physical-Device Test.

## Default demo Melody

Draft MicroPython syntax. Octave placement and held-note
duration must be confirmed by listening in Emulator and on
hardware.

    import music
    demo_melody = [
        # Never gonna give you up (pickups + 1 full bar = 20 units)
        "a4:1", "b4:1", "d5:1", "b4:1",
        "f#5:3", "f#5:3", "e5:6",
        "a4:1", "b4:1", "d5:1", "b4:1",

        # Never gonna let you down (1 full bar = 16 units)
        "e5:3", "e5:3", "d5:2", "c#5:1", "b4:3",
        "a4:1", "b4:1", "d5:1", "b4:1",

        # Never gonna run around and (1 full bar = 16 units)
        "d5:4", "e5:2", "c#5:3", "b4:1", "a4:2",
        "a4:2", "e5:2",

        # desert you (1 full bar = 16 units)
        "d5:8", "r:8",
    ]
    music.set_tempo(ticks=4, bpm=120)
    music.play(demo_melody, wait=False)

## Parity matrix requirement

Parity matrix below has one structured entry per capability.
Required fields:

- MakeCode Reference capability
- MicroPython API
- Studio surface: Snippet, picker, editor, or completion
- Emulator Board
- V2 behavior
- V1 fallback
- Physical-Device Test
- Gap or divergence

Research covered MakeCode Music playback, Input sound
sensing, Sound Pin output, MicroPython music, audio, Speaker,
microphone, pin APIs, plus external Emulator support.

## Glossary resolution

GLOSSARY.md now defines:

- Sound Effect, Speaker, Volume, Sound Pin
- Loud Event, Quiet Event
- Loud Threshold, Quiet Threshold
- Melody Editor, Sound-Effect Editor

MakeCode terms pitch pin and sound expression stay in
MakeCode Reference capability fields only.

## Proposed implementation phases

1. Parity matrix, glossary, spec agreement pass. Complete.
2. Runtime Snippet entries, completions, default demo Melody,
   Emulator Mute verification.
3. Built-in Melody and Sound Effect pickers with preview.
4. Beginner-first Melody Editor and Sound-Effect Editor.
5. V1 detection labels, warnings, guided fixes.
6. Physical-Device Test pass and documentation agreement pass.

## Acceptance gates

- Parity matrix complete with explicit gaps and divergences.
- Beginner first success path tested with starter content and
  preview before insert.
- Generated MicroPython readable and visible before insert.
- Emulator Board behavior proven or explicitly unsupported for
  each capability.
- V2 Physical-Device Test passes for speaker, microphone,
  playback claims.
- V1 degradation tested or explicitly marked untested.
- Studio test, typecheck, build pass.
- Root format:check, lint, typecheck pass.
- Global spec, feature spec, README, AGENTS, GLOSSARY, domain
  docs, and ADR 0001 agree.

## MakeCode Reference inventory

Source order locked by decision 12. Extensions excluded.

### Music playback

- Play tone for duration.
- Ring tone continuously.
- Rest for duration.
- Play melody string at tempo, with Melody Editor and Gallery.
- Start built-in Melody once, forever, and background variants.
- Stop melody all, foreground, or background.
- Melody event handler.
- Play playable tone, Melody, or sound expression until done,
  in background, or looping in background.
- Stop all sounds, including queued sounds.
- Beat duration, tempo read, set tempo, change tempo.
- Volume read and set volume.

### Sound effects and speaker

- Play built-in sound effect until done or in background, V2.
- Built-in effects: giggle, happy, hello, mysterious, sad,
  slide, soaring, spring, twinkle, yawn.
- Create sound expression with waveform, start and end
  frequency, start and end volume, duration, effect, and
  interpolation.
- Waveforms: sine, sawtooth, triangle, square, noise.
- Effects: none, tremolo, vibrato, warble.
- Interpolation: linear, curve, logarithmic.
- Set built-in speaker on or off on V2.
- Speaker off sends sound to pitch pin.

### Input sound sensing

- Sound level from microphone, 0 to 255, V2 only.
- On loud sound event, V2 only.
- On quiet sound event, V2 only.
- Set loud sound threshold, V2 only.
- Set quiet sound threshold, V2 only.

### Pin sound output

- Set pitch pin to P0, P1, or P2.
- Play pitch frequency for duration on pitch pin.
- Sound effects can play at pin set for sound output.

### Excluded extension

- Sound level in decibels is an extension and stays out.

## Parity matrix entries

Structured entries follow decision 15. Emulator Board is
audible and V2-like. Divergence is labeled, never silent.

### Play tone for duration

- MakeCode Reference capability: play tone for beat duration.
- MicroPython API: music.play note string, or music.pitch Hz.
- Studio surface: Music snippet, note picker, beat picker, preview.
- Emulator Board: audible tone, active note and pin shown.
- V2 behavior: speaker and P0 by default, chosen pin explicit.
- V1 fallback: guide speaker or headphones on chosen pin.
- Physical-Device Test: run A4 for one beat and hear tone.
- Gap or divergence: note form follows current tempo.

### Ring tone continuously

- MakeCode Reference capability: ring tone until stopped.
- MicroPython API: music.pitch frequency, -1, wait=False.
- Studio surface: Music snippet, note picker, start and stop preview.
- Emulator Board: continuous tone with visible ringing state.
- V2 behavior: speaker and P0 by default, chosen pin explicit.
- V1 fallback: guide speaker or headphones on chosen pin.
- Physical-Device Test: ring A4, run stop, hear silence.
- Gap or divergence: wait=False is explicit in generated code.

### Rest for duration

- MakeCode Reference capability: rest for beat duration.
- MicroPython API: music.play rest note string.
- Studio surface: Music snippet and Melody editor rest insert.
- Emulator Board: silent interval with visible rest state.
- V2 behavior: timed silence inside playback sequence.
- V1 fallback: same sequence timing, no speaker needed.
- Physical-Device Test: tone, rest, tone pattern has audible gap.
- Gap or divergence: rest does not stop background sound.

### Play melody string at tempo

- MakeCode Reference capability: melody string, editor, Gallery.
- MicroPython API: music.set_tempo and music.play note list.
- Studio surface: Melody editor, Gallery, tempo, preview, insert.
- Emulator Board: audible melody, current note highlighted.
- V2 behavior: speaker and P0 by default, chosen pin explicit.
- V1 fallback: guide speaker or headphones on chosen pin.
- Physical-Device Test: play Gallery and edited melody in order.
- Gap or divergence: Gallery tunes are Studio starter content.

### Start built-in Melody

- MakeCode Reference capability: once, forever, background variants.
- MicroPython API: music.play built-in Melody, wait, loop.
- Studio surface: Melody picker, mode picker, preview, insert.
- Emulator Board: audible Melody with mode and stop state shown.
- V2 behavior: speaker and P0 by default, chosen pin explicit.
- V1 fallback: guide speaker or headphones on chosen pin.
- Physical-Device Test: once, background, loop, then stop.
- Gap or divergence: forever foreground blocks and is labeled.

### Stop melody

- MakeCode Reference capability: stop all, foreground, background.
- MicroPython API: music.stop with optional pin.
- Studio surface: Music stop snippet with scope divergence label.
- Emulator Board: audible melody stops, state clears by event.
- V2 behavior: stops speaker and pin music playback.
- V1 fallback: stops pin music playback.
- Physical-Device Test: loop Melody, stop, hear silence.
- Gap or divergence: foreground and background both stop all.

### Melody event handler

- MakeCode Reference capability: handler for melody events.
- MicroPython API: wait=True sequence, no music callback.
- Studio surface: guided started and ended pattern picker.
- Emulator Board: started and ended playback events shown.
- V2 behavior: code after wait=True runs after Melody ends.
- V1 fallback: same sequence, guide Sound Pin output.
- Physical-Device Test: Melody ends, then display changes.
- Gap or divergence: background music end is not observable.

### Play playable

- MakeCode Reference capability: tone, Melody, sound expression modes.
- MicroPython API: music.play wait and loop, audio.play wait.
- Studio surface: playable picker, mode picker, preview, insert.
- Emulator Board: audible playable with mode and stop state.
- V2 behavior: speaker and P0 by default, chosen pin explicit.
- V1 fallback: Tone and Melody on Sound Pin, Sound Effect guided.
- Physical-Device Test: done and background modes for each type.
- Gap or divergence: looping sound effect repeats in foreground.

### Stop all sounds

- MakeCode Reference capability: stop all including queued sounds.
- MicroPython API: music.stop and audio.stop.
- Studio surface: stop all sounds snippet and preview stop.
- Emulator Board: all audible playback stops by event.
- V2 behavior: stops speaker and pin music and audio.
- V1 fallback: stops pin playback, V2 sounds guided.
- Physical-Device Test: background sound, stop all, silence.
- Gap or divergence: no queued sound model to clear.

### Beat duration

- MakeCode Reference capability: beat fraction as duration.
- MicroPython API: computed from music.get_tempo bpm.
- Studio surface: beat picker in tone, rest, duration fields.
- Emulator Board: beat timing follows tempo state.
- V2 behavior: same tempo math for speaker and pin.
- V1 fallback: same tempo math for pin playback.
- Physical-Device Test: tempo 60 and 120 change tone length.
- Gap or divergence: generated expression is shown plainly.

### Tempo read, set, and change

- MakeCode Reference capability: tempo read, set, change by amount.
- MicroPython API: music.get_tempo and music.set_tempo.
- Studio surface: tempo snippet, bpm picker, change picker.
- Emulator Board: tempo state shown, preview follows tempo.
- V2 behavior: same tempo state for speaker and pin.
- V1 fallback: same tempo state for pin playback.
- Physical-Device Test: set 60, change plus 60, hear faster.
- Gap or divergence: change pattern preserves ticks explicitly.

### Volume read and set

- MakeCode Reference capability: volume read and set, 0 to 255.
- MicroPython API: set_volume value, no direct volume read.
- Studio surface: volume slider, preview tone, named value insert.
- Emulator Board: volume state shown, preview loudness follows.
- V2 behavior: Speaker and Sound Pin Volume changes.
- V1 fallback: detect V1, guide manual guard or removal.
- Physical-Device Test: set 32 then 255, hear difference.
- Gap or divergence: read value can drift from device state.

### Built-in Sound Effect choices

- MakeCode Reference capability: built-in sound effect list and play.
- MicroPython API: audio.play with Sound built-in value.
- Studio surface: sound effect picker, mode picker, preview.
- Emulator Board: audible effect, playing state shown by event.
- V2 behavior: speaker and P0 by default, chosen pin explicit.
- V1 fallback: detect V1, guide manual Melody replacement.
- Physical-Device Test: play each listed effect, hear distinct sound.
- Gap or divergence: names follow MicroPython Sound values.

### Custom Sound Effect

- MakeCode Reference capability: create sound expression parameters.
- MicroPython API: audio.SoundEffect waveform, fx, shape fields.
- Studio surface: guided editor, plain sliders, preview, insert.
- Emulator Board: audible preview with shape shown.
- V2 behavior: speaker and P0 by default, chosen pin explicit.
- V1 fallback: detect V1, guide manual Melody replacement.
- Physical-Device Test: test waveform, effect, shape variants audibly.
- Gap or divergence: plain labels map to SoundEffect fields.

### Speaker on and off

- MakeCode Reference capability: set built-in speaker on or off.
- MicroPython API: speaker.on and speaker.off.
- Studio surface: speaker toggle snippet with pin route label.
- Emulator Board: speaker state shown, pin route shown.
- V2 behavior: off routes sound to pin0, on restores speaker.
- V1 fallback: detect V1, guide manual guard and pin wiring.
- Physical-Device Test: speaker off, pin0 audible, speaker on.
- Gap or divergence: P1 and P2 need explicit pin argument.

### Input Sound Level

- MakeCode Reference capability: sound level 0 to 255, V2 only.
- MicroPython API: microphone.sound_level value.
- Studio surface: Input snippet and Emulator level meter.
- Emulator Board: simulated level slider and meter shown.
- V2 behavior: microphone level updates from room sound.
- V1 fallback: detect V1, guide manual guard or removal.
- Physical-Device Test: quiet room low, clap high on display.
- Gap or divergence: level is relative, not decibels.

### Loud Event

- MakeCode Reference capability: on loud sound handler, V2 only.
- MicroPython API: microphone.was_event SoundEvent.LOUD check.
- Studio surface: Input guided main-loop pattern, threshold link.
- Emulator Board: clap control fires loud event state.
- V2 behavior: crossing loud threshold queues loud event.
- V1 fallback: detect V1, guide manual guard or removal.
- Physical-Device Test: clap once, display changes once.
- Gap or divergence: explicit loop check, no callback handler.

### Quiet Event

- MakeCode Reference capability: on quiet sound handler, V2 only.
- MicroPython API: microphone.was_event SoundEvent.QUIET check.
- Studio surface: Input guided main-loop pattern, threshold link.
- Emulator Board: level drop after loud fires quiet event state.
- V2 behavior: crossing quiet threshold downwards queues event.
- V1 fallback: detect V1, guide manual guard or removal.
- Physical-Device Test: clap, then silence, display changes.
- Gap or divergence: explicit loop check, no callback handler.

### Set Loud Threshold

- MakeCode Reference capability: set loud threshold, V2 only.
- MicroPython API: microphone.set_threshold SoundEvent.LOUD value.
- Studio surface: threshold slider on Input level meter.
- Emulator Board: loud marker moves, clap sensitivity follows.
- V2 behavior: upward crossing at chosen level queues loud.
- V1 fallback: detect V1, guide manual guard or removal.
- Physical-Device Test: low threshold fires, high threshold resists.
- Gap or divergence: lowering below quiet also lowers quiet.

### Set Quiet Threshold

- MakeCode Reference capability: set quiet threshold, V2 only.
- MicroPython API: microphone.set_threshold SoundEvent.QUIET value.
- Studio surface: threshold slider on Input level meter.
- Emulator Board: quiet marker moves, return to quiet follows.
- V2 behavior: downward crossing at chosen level queues quiet.
- V1 fallback: detect V1, guide manual guard or removal.
- Physical-Device Test: loud input, silence, Quiet Event fires.
- Gap or divergence: raising above loud also raises loud.

### Set Sound Pin

- MakeCode Reference capability: set pitch pin to P0, P1, or P2.
- MicroPython API: per-call pin argument, named sound_pin value.
- Studio surface: sound pin picker, wiring diagram, named insert.
- Emulator Board: selected pin highlighted, route shown.
- V2 behavior: speaker plus selected pin unless speaker off.
- V1 fallback: selected pin only, guide speaker wiring.
- Physical-Device Test: speaker off, P1 audible, P0 silent.
- Gap or divergence: no global Sound Pin state in MicroPython.

### Play pitch on Sound Pin

- MakeCode Reference capability: pitch frequency and duration on pin.
- MicroPython API: music.pitch frequency, duration, pin=sound_pin.
- Studio surface: frequency slider, duration picker, pin label.
- Emulator Board: audible pitch, selected pin highlighted.
- V2 behavior: speaker plus selected pin unless speaker off.
- V1 fallback: selected pin only, guide speaker wiring.
- Physical-Device Test: speaker off, 440 Hz on P2 for one second.
- Gap or divergence: duration is milliseconds, not beats.

### Sound Effect at Sound Pin

- MakeCode Reference capability: sound effects at sound output pin.
- MicroPython API: audio.play effect with pin=sound_pin.
- Studio surface: effect picker inherits sound pin label.
- Emulator Board: audible effect, selected pin highlighted.
- V2 behavior: speaker plus selected pin unless speaker off.
- V1 fallback: detect V1, guide manual Melody replacement.
- Physical-Device Test: speaker off, effect audible on P1.
- Gap or divergence: effect pin is chosen per call.

### Excluded decibel extension

- MakeCode Reference capability: sound level in decibels extension.
- MicroPython API: none in core scope.
- Studio surface: no snippet, picker, editor, or completion.
- Emulator Board: relative level only, no decibel readout.
- V2 behavior: microphone relative level only.
- V1 fallback: no microphone, guidance labels unavailable.
- Physical-Device Test: none, excluded from parity claim.
- Gap or divergence: extension stays out by decision 9.

## Matrix status

Parity matrix covers the recorded inventory. Glossary terms
are resolved in GLOSSARY.md. Spec agreement pass passed.
