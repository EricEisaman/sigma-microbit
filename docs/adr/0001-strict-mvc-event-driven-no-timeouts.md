# ADR 0001: Strict MVC, Event Driven, No Timeouts

Status: accepted
Date: 2027-01-01

## Context

Studio is beginner-first MicroPython authoring for micro:bit.
Audio, sound, and music work adds playback, editors, Emulator
Board state, device connection state, and hardware guidance.
These surfaces can drift into ad hoc state, timeout polling,
and view-owned logic if architecture is left implicit.

## Decision

Studio architecture is strict MVC and strict event driven,
with no timeouts.

- Model owns state and domain rules.
- View renders state and emits user intent events.
- Controller handles events and coordinates Model and View.
- State changes flow through events, not timeout polling.
- Playback and device state come from events where available.

## Rationale

Beginner-first authoring needs predictable state. A noob
should preview, insert readable MicroPython, run on Emulator
Board or device, and see one clear result. Event flow keeps
playback, editor, connection, and guidance state traceable.
Strict MVC keeps domain rules testable without view logic.

## Alternatives considered

- Timeout polling for playback or device state. Rejected
  because it hides state transitions and creates race-prone
  guidance.
- View-owned audio and editor state. Rejected because domain
  rules become hard to test and reuse.
- Helper-heavy generated MicroPython for parity gaps.
  Rejected for this feature because readable generated code
  is the beginner contract. Plain emulation with labeled
  divergence is preferred.

## Consequences

- New surfaces name Model, View, and Controller boundaries.
- Playback completion, connection change, and hardware
  guidance are events, not timeout checks.
- Generated event checks belong in explicit main loop
  patterns, never timeout polling.
- Specs link this ADR when architecture affects behavior.
