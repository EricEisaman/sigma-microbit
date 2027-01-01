---
name: implement-spec
description: Implement a whole spec by running its ready ticket frontier in parallel onto one integration branch.
disable-model-invocation: true
---

# Implement Spec

Implement the whole spec in one orchestrated run. Read the
spec and its tickets as a task graph, work the ready frontier
in parallel, and land everything on one integration branch.

Use implement per ticket instead when the user wants to drive
each ticket personally or clear context between tickets.

## Before starting

1. Fetch the spec and every ticket from the issue tracker.
   State the spec title, ticket count, and blocking edges.
2. Verify the tracker target is EricEisaman/sigma-microbit.
   Stop if the target differs.
3. Read GLOSSARY.md, docs/agents/domain.md, and
   docs/agents/issue-tracker.md before naming or claiming work.
4. Confirm the integration branch name with the user. It
   follows feature/my-feature and starts from current main
   unless the user names another base.
5. Refuse a dirty or ambiguous starting tree. Report the
   exact paths and wait for direction.

## Task graph

- A ticket is ready only when every blocker is closed or
  already landed on the integration branch.
- The frontier is every ready, unclaimed ticket.
- Recompute the frontier after each ticket lands.
- Never start a ticket whose blockers are still open.

## Parallel execution

- Claim each frontier ticket before assigning it, following
  docs/agents/issue-tracker.md. Never assign one ticket twice.
- Run implementer subagents only on frontier tickets whose
  expected file surfaces are disjoint. Sequence overlapping
  tickets instead of forcing parallel work.
- Give each implementer one ticket, the spec, the glossary
  terms it touches, and the integration branch base commit.
- Each implementer follows implement and drives tdd at the
  seams named by the ticket. No implementer widens scope.
- Each implementer commits only its ticket on its own branch
  or worktree and reports tests, files changed, and risks.
- Stop the run when a ticket needs a product decision, a
  physical micro:bit check, or an upstream change. Report
  the exact blocker and wait for direction.

## Integration

1. Land finished tickets onto the integration branch in
   dependency order, one ticket at a time.
2. After each landing, run the narrowest proving check for
   that ticket and inspect git status --short.
3. Resolve conflicts by preserving both tickets' accepted
   behavior. Never drop a ticket silently to make it fit.
4. Recompute the frontier. Assign newly ready tickets only
   after their blockers have landed and checks pass.
5. Close a ticket only after its commit is on the
   integration branch and its acceptance criteria pass.

## Review and finish

1. When every ticket has landed, run the full verification
   required by the repository docs and package scripts.
2. Run code-review once over the whole integration branch
   against its base. Fix accepted findings on that branch.
3. Rerun affected checks after review fixes. Repeat review
   only when fixes change behavior or architecture.
4. Do not merge the integration branch into main and do not
   close the parent spec unless the user explicitly asks.
5. Report the branch, ticket commits, checks run, review
   outcome, and every path not verified on physical hardware.

## Sigma Microbit amendment

- Scope Studio work to apps/sigma-microbit unless the spec
  explicitly names another surface.
- Use GLOSSARY.md vocabulary in tickets, code, tests, and
  reports. Update the glossary when a ticket coins a term.
- Treat Microsoft MakeCode as a reference for behavior and
  interaction patterns, not as code to copy wholesale.
- Retain our upstream copy. Diverge purposely and cherry-pick
  selectively. Never blanket-pull upstream unless asked.
- Author a helper script in scripts/ when a repeated step is
  fragile, dense, hard to verify, or reusable. Index it in
  scripts/README.md and use it instead of repeating prose.
- Never describe a hardware path as verified until a physical
  micro:bit test passes.
