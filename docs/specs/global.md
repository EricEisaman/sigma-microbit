# Sigma Microbit Global Spec

Status: active agreement anchor.

## Purpose

This global spec records product invariants that every feature
spec must agree with. It does not replace README.md, AGENTS.md,
GLOSSARY.md, docs/agents/domain.md, or docs/adr/.

README.md is the public overview. AGENTS.md is agent workflow.
GLOSSARY.md is domain vocabulary. ADRs record architecture
decisions. This file is the product agreement anchor.

## Spec agreement rule

Whenever a feature spec is requested or changed, the feature
spec, this global spec, README.md, AGENTS.md, GLOSSARY.md,
docs/agents/domain.md, and touching ADRs must be brought into
agreement on the same branch.

If a feature spec conflicts with this global spec or a
touching ADR, conflict must be resolved explicitly before
the feature spec is ready-for-agent.

Resolution means updating global spec, feature spec, or ADR,
or recording deliberate supersession with rationale.
Silent drift is not allowed.

## Product invariants

- Studio in apps/sigma-microbit is the default product surface.
- Studio authoring scope is MicroPython code.
- MakeCode Reference behavior may inspire capability and
  interaction. Studio does not become a block editor or a
  JavaScript API surface.
- Studio architecture is strict MVC and strict event
  driven, with no timeouts. State changes flow through
  events, not timeout polling.
  See [ADR 0001](../adr/0001-strict-mvc-event-driven-no-timeouts.md).
- Beginner-first authoring is the standard. A total noob
  should reach first success fast, preview before inserting
  generated code when preview is possible, and see readable
  MicroPython.
- Advanced controls may exist, but they should not block first
  success.
- Snippet insertion brings missing imports and the usage block.
  Imports already present are not duplicated.
- Student code is not silently rewritten. Fallbacks, Transport
  choice, runtime refusal, and hardware limits are explicit.
- USB and Bluetooth are explicit Transport choices, not a
  hidden fallback chain.
- Bluetooth Send is V2 partial flash with a runtime identity
  gate. Mismatch refuses and writes nothing.
- USB is the explicit full flash and recovery path.
- Audio, sound, and music upgrades come before radio work.
- Emulator code starts only from the Emulator Board play button.
  Studio sends code only in response to that play request, so
  Emulator sound is created from the student's user event.
- Radio work is separate and requires Dual Emulator behavior.
- Never describe Send, Run Device, Transport, radio, Speaker,
  microphone, or other hardware paths as verified until a
  Physical-Device Test passes.
- GLOSSARY.md terms are used exactly. A missing concept is a
  domain-modeling signal, not permission to coin a synonym.
- Work happens on a feature branch and is proven worthy before
  push, pull request, review, and merge into main.
- The issue tracker pattern is load-bearing. The only issue
  target is EricEisaman/sigma-microbit.
- GitHub issues were disabled when this global spec was
  created. Repo spec docs are the source of truth until issues
  are enabled or this decision changes.

## Surfaces

- apps/sigma-microbit: Studio.
- packages/microbit-connection: retained upstream library.
  Touch only when named or Studio work truly requires it.
- apps/demo: upstream demo. Reference only unless named.
- apps/hardware-test: hardware checks. Physical results count
  only when a real micro:bit test passes.
- third-party: vendored dependencies. Do not edit casually.

## Verification gates

Studio verification must not be claimed from root dev, build, or
test alone.

- From the root, npm run dev:sigma-microbit starts Studio.
- Studio test, typecheck, and build run from
  apps/sigma-microbit or with the sigma-microbit-studio
  workspace selector.
- Root format:check, lint, and typecheck cover the repo.
- Hardware claims require a Physical-Device Test.

## Feature spec index

| Feature spec                             | Status          |
| ---------------------------------------- | --------------- |
| docs/specs/audio-sound-music-upgrades.md | Ready-for-agent |
