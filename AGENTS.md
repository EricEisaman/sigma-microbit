# Sigma Microbit

Sigma Microbit is our retained copy and purposeful divergence
from upstream microbit-connection. The product surface is the
Studio in apps/sigma-microbit. Upstream are core developers of
de facto firmware and APIs. Cherry-pick selectively. Never
blanket-pull upstream unless the user explicitly asks.

## Read first

- GLOSSARY.md: domain vocabulary. Use its terms exactly.
- docs/agents/domain.md: how to consume domain docs and ADRs.
- docs/specs/global.md: product agreement anchor. Feature
  specs must agree with it before ready-for-agent.
- docs/adr/: architecture decisions. Read ADRs that touch
  the area before changing specs or implementation.
- docs/agents/issue-tracker.md: tracker is EricEisaman/sigma-microbit.
- docs/agents/triage-labels.md: canonical triage label mapping.
- .agents/skills/ask-matt/SKILL.md: which skill flow fits.

## Surfaces

- apps/sigma-microbit: Studio. Default scope for product work
  unless the task explicitly names another surface.
- packages/microbit-connection: retained upstream library for
  USB, Bluetooth, radio bridge, and flashing.
- apps/demo: upstream demo. Reference only unless named.
- apps/hardware-test: hardware checks. Physical results only
  count when a real micro:bit test passes.
- third-party: vendored dependencies. Do not edit casually.

## Studio source

- src/main.ts and src/editor.ts: Studio shell and editing.
- src/emulator.ts: Emulator and Emulator Board behavior.
- src/snippets.ts: Snippet Categories, including Music and Radio.
- src/device-core.ts: Device Core, Transport, Send, Run Device.
- src/projects.ts: Project Store and Active Project.
- src/terminal.ts: Terminal and Terminal Target.
- tests/: Studio tests. Add tests at the highest useful seam.

## Commands

Studio commands run from apps/sigma-microbit, or with the
workspace selector sigma-microbit-studio from the root.
From the root, npm run dev:sigma-microbit starts the
Studio dev server on port 5173.

- npm run dev: Studio dev server on port 5173.
- npm run test: Studio tests once.
- npm run typecheck: Studio TypeScript check.
- npm run build: copy hex files, typecheck, Vite build.

Root commands are upstream-shaped. Root dev, build, and test
target the demo and library, not the Studio. Root typecheck
runs every workspace that defines it. Root lint and
format:check cover the repo. Do not claim Studio verification
from root dev, build, or test alone.

## Reference and sequencing

- Microsoft MakeCode is the MakeCode Reference: inspiration
  for behavior and interaction, including Dual Emulator
  patterns. It is not code to copy wholesale.
- Audio, sound, and music upgrades come before radio work.
  Music Category, Melody, Tone, Tempo, Sound Level, Sound
  Effect, Speaker, Volume, Sound Pin, Loud Event, Quiet Event,
  Loud Threshold, Quiet Threshold, Melody Editor, and
  Sound-Effect Editor are glossary terms, not loose synonyms.
- Radio work is separate. Radio Code requires a Dual Emulator
  with two Emulator Boards: Same-Code Pair by default, and
  Paired Projects for different code side by side.
- Never describe Send, Run Device, Transport, radio, Speaker,
  microphone, or other hardware paths as verified until a
  Physical-Device Test passes.

## Agent workflow

- Work on a feature/my-feature branch. Prove the work worthy
  before push, pull request, review, and merge into main.
- The issue tracker pattern is load-bearing. Specs, tickets,
  blocking edges, triage labels, and frontier work follow
  docs/agents/issue-tracker.md and triage-labels.md.
- Never file Sigma Microbit issues into upstream trackers.
  The only issue target is EricEisaman/sigma-microbit.
- Spec compliance pathway: when a feature spec is requested
  or changed, read docs/specs/global.md and touching ADRs,
  reconcile feature spec with global spec, ADRs, README,
  AGENTS, GLOSSARY, domain docs, and do not mark
  ready-for-agent while conflicts or glossary gaps remain.
- Studio architecture is strict MVC and strict event driven,
  with no timeouts. See ADR 0001 in docs/adr/.
- grill-me and implement-spec are first-class patterns, not
  optional extras. Use ask-matt when the flow is unclear.
- Author helper scripts in scripts/ when a step is repeated,
  fragile, dense, hard to verify, or reusable. Index every
  helper in scripts/README.md and use it when appropriate.
- When guiding the user in Codespaces, use the
  codespaces-safe-command-blocks skill: one paste-ready block
  at a time, then wait for complete output.

## Retained upstream library

packages/microbit-connection keeps the upstream shape: factory
functions for WebUSB, Web Bluetooth, and radio bridge are the
public entry points. Flashing, BLE services, board identity,
and Capacitor branches live there. Touch that package only
when the task names it or Studio work truly requires it.

Related upstream checkouts may not exist beside this repo.
Ask the user before relying on sibling paths for Capacitor
plugins, native apps, bootloader, CODAL, or DAL reference.
