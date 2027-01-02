# Domain Docs

How the engineering skills should consume Sigma Microbit
domain documentation when exploring the codebase.

## Before exploring, read these

- GLOSSARY.md at the repo root. It is the single-context
  glossary for Studio, connection, sending, and running.
- docs/adr/: ADRs that touch the area. Read them before
  changing specs or implementation.
- AGENTS.md for surfaces, commands, and upstream boundary.
- docs/agents/issue-tracker.md before specs or tickets.
- docs/specs/global.md before feature specs. Feature specs
  must agree with global spec and touching ADRs before
  ready-for-agent.

There is no GLOSSARY-MAP.md and no multi-context split. Do
not invent contexts for apps/demo or the retained library.
Those are upstream surfaces, not separate Sigma domains.

## File structure

/
GLOSSARY.md
AGENTS.md
docs/adr/ decisions, when they exist
docs/agents/ tracker, labels, domain consumption
docs/specs/ global spec and feature specs
apps/sigma-microbit/ Studio, default product surface
packages/microbit-connection/ retained upstream library

## Use the glossary vocabulary

When output names a domain concept in an issue, spec, test,
refactor, or report, use the GLOSSARY.md term exactly. Do
not drift to synonyms the glossary avoids. Load-bearing
terms include Studio, Project, Snippet Category, Music
Category, Melody, Tone, Tempo, Sound Level, Sound Effect,
Speaker, Volume, Sound Pin, Loud Event, Quiet Event, Loud
Threshold, Quiet Threshold, Melody Editor, Sound-Effect
Editor, Emulator, Dual Emulator, Radio Code, Radio Group,
and Radio Message.

More load-bearing terms: Same-Code Pair, Paired Projects,
MakeCode Reference, Transport, Device Core, Send, Run Device,
and Physical-Device Test.

If the concept is not in the glossary, that is a signal:
either the language is invented or there is a real gap. Note
it for domain-modeling. Do not silently coin a synonym in a
spec, ticket, code, or test name.

## Reference boundaries

- MakeCode Reference means Microsoft MakeCode behavior and
  interaction inspiration, especially Dual Emulator radio
  testing. Name the pattern borrowed and divergence kept.
- Upstream microbit-connection terms describe retained library
  behavior. They do not rename Studio concepts.
- Audio, sound, and music language comes before radio language
  in sequencing, but both belong in the same glossary.

## Flag ADR conflicts

If output contradicts an existing ADR, surface it explicitly
rather than silently overriding. Quote the ADR number and
decision, then state why reopening may be worth it.

Example shape: Contradicts ADR-0007, but worth reopening
because the Studio surface changed the constraint.

## Flag spec conflicts

If feature spec conflicts with docs/specs/global.md or a
touching ADR, surface conflict explicitly and reconcile
global spec, feature spec, ADRs, README, AGENTS, GLOSSARY,
and domain docs before ready-for-agent.
