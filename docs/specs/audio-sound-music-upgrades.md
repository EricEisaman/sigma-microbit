# Audio, Sound, and Music Upgrades

Status: draft grill record. Not ready-for-agent until parity
matrix is complete.

Global spec: docs/specs/global.md
Branch: feature/audio-sound-music-upgrades

## Locked decisions

1. Full Studio capability upgrade, not Snippets only.
2. Capability parity with MakeCode Reference, plus end-to-end
   extras when possible, constrained to MicroPython code only.
3. Music Category is playback home. Input is microphone
   sensing.
4. Runtime parity plus Melody and sound-effect editors, phased
   in tickets.
5. Beginner-first guided editors. Starter content, preview
   before insert, plain labels, safe defaults, readable
   generated MicroPython, advanced controls collapsed.
6. Default loaded demo plays locked demo Melody once on Run, in
   background.
7. V2-first hardware baseline with V1 graceful degradation.
8. Connected V1 detection guides student. Studio labels
   V2-only authoring actions and warns before Send or Run
   Device when code contains V2-only calls.
   Studio never silently rewrites code.
9. Parity inventory boundary is core Music playback, Input
   sound sensing, and pin sound output. Extensions out.
10. Repo spec doc is source of truth while GitHub issues are
    disabled.
11. docs/specs/global.md is agreement anchor. Feature spec and
    global spec must agree whenever either changes.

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
- Speaker control, volume, built-in sound effects, custom
  sound-effect authoring when supported end to end.
- Input Sound Level, loud and quiet sensing, threshold
  authoring when supported end to end.
- Pin sound output choice for Melody and Tone playback.
- Emulator Mute behavior and explicit unsupported states where
  Emulator Board behavior cannot support capability.
- V1 connected-device detection, labels, warnings, guided
  fixes.
- Default loaded demo Melody.
- Glossary updates for new domain concepts before spec is
  ready-for-agent.
- README, AGENTS, GLOSSARY, domain docs, global spec, feature
  spec brought into agreement.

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
        "a4:2", "b4:2", "d5:2", "b4:2",
        "f#5:3", "f#5:2", "e5:4",
        "a4:2", "b4:2", "d5:2", "b4:2",
        "e5:3", "e5:2", "d5:2", "c#5:2",
        "b4:4",
        "a4:2", "b4:2", "d5:2", "b4:2",
        "d5:4", "e5:2", "c#5:2", "a4:4",
        "a4:2", "e5:2", "d5:4",
    ]
    music.set_tempo(ticks=4, bpm=120)
    music.play(demo_melody, wait=False)

## Parity matrix required

Before implementation tickets are cut, build parity matrix with
one row per capability. Required columns:

- MakeCode Reference capability
- MicroPython API
- Snippet, picker, editor, or completion surface
- Emulator Board behavior
- V2 behavior
- V1 behavior and guided fallback
- Physical-Device Test
- Gap or divergence decision

Research must cover MakeCode Music playback, Input sound
sensing, pin sound output, MicroPython music, audio, speaker,
microphone, pin APIs, plus external Emulator support.

## Glossary gaps to resolve

Current glossary avoids several terms parity may require.
Resolve through domain modeling before ready-for-agent:

- Sound effect
- Speaker
- Volume
- Loud event and quiet event
- Sound threshold
- Pin output for playback
- Melody editor and sound-effect editor

## Proposed implementation phases

1. Parity matrix, glossary updates, spec agreement pass.
2. Runtime Snippet entries, completions, default demo Melody,
   Emulator Mute verification.
3. Built-in Melody and sound-effect pickers with preview.
4. Beginner-first Melody editor and sound-effect editor.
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
  docs agree.
