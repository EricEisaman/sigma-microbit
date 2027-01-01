---
name: implement
description: "Implement a piece of work based on a spec or set of tickets."
disable-model-invocation: true
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it (and its spec, if any) from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Run typechecking regularly, single test files regularly, and the full test suite once at the end.

Once done, commit your work to the current branch.

Then call the Skill tool with "code-review" to review all commits made in this session. Commit any fixes on top.

## Sigma Microbit project amendment

- Scope work to apps/sigma-microbit Studio unless the task
  explicitly names another surface.
- Read GLOSSARY.md and docs/agents/domain.md before naming
  modules, categories, blocks, or emulator behavior.
- Treat MakeCode as the major reference for category and block
  clarity, not as a design to copy without adaptation.
- Treat upstream micro:bit code as a selective cherry-pick
  source. Diverge intentionally; never blanket-pull upstream.

## Event-driven architecture

- Connection, emulator, audio, and radio state changes are
  typed events with explicit completion, cancellation, failure.
- Readiness comes from events and promises. No polling loops
  stand in for readiness.
- Device timing is modeled explicitly: pause, tempo, tone, and
  message timing stay visible, deterministic, and testable.
- Hidden timeout chains do not carry architecture state.

## Visual architecture

- Clean responsive Studio shell required.
- Category, block, sound, music, and radio language follows
  GLOSSARY.md.
- No bare placeholder shell passes review.
- Verify responsive behavior on the dev server.
- State plainly when behavior still needs physical micro:bit
  verification.
