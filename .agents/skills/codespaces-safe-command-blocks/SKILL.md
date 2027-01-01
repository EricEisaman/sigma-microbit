---
name: codespaces-safe-command-blocks
description: Safe Codespaces blocks. Use for commands, edits, commits, recovery, or authoring and using helper scripts.
---

# Codespaces Safe Command Blocks

Guide one specific action at a time. Wait for output before advancing.
Crash cause stays unverified unless output proves it.

## Block shape

- One mutation per block. Append, cleanup, commit, push stay separate.
- Target 25 lines or fewer. Split larger writes into chunks.
- Keep lines short. Prefer plain ASCII in pasted literals.
- No heredocs for file creation or editing.

## Paste hazards

- Avoid unicode regex in pasted cleanup commands.
- Avoid entity-trigger proper names inside code literals.
- Use abbreviations in literals when markup injection is a risk.
- Never combine append, cleanup, and multi-grep verification.
- Long single lines count as risk even when line count stays low.

## File writes

- Append with printf chunks. Checkpoint line count and tail.
- Confirm landed state before the next chunk.
- Edit, verify, commit, and push in separate blocks.
- Preserve full files. No truncation to make a block fit.

## Crash recovery

- Never rerun a crashed block blindly.
- Diagnose landed state: line count, tail, status.
- Resume from what landed, not from the intended block.
- Shrink the next block. Separate mutation from verification.

## Done check

- Output proves the mutation landed.
- Status shows only intended paths.
- Next step waits for user output.

## Output hazards

- Budget output, not only paste size.
- Prefer single-line blocks when one command suffices.
- Redirect noisy diagnostics to /tmp, then show line count and tail.
- Cap tree, list, and peer output with head or tail.
- Package manager checks run redirected. Terminal shows tail only.
- Recovery after crash starts with one single-line status command.
- This repo uses npm with package-lock.json.
- Do not import package-manager bans from other repos.
- Inspect peer risk from package.json and package-lock.json.
- Named-command bans need evidence in this repo.

## Hazard classes from published research

- No published Codespaces command blocklist was found.
  Fuzzing research targets escape parsers, not command names.
- Output hazards: raw binary, untrusted text, dense OSC, DCS, or APC,
  graphics protocols, huge repeats, title or clipboard queries.
- Input hazards: long pastes and long single lines.
  Shell integration echoes the command line in OSC 633 sequences.
- Process hazards: memory or CPU spikes, worker fanout,
  package graph resolution, first-run toolchain proxy downloads.
- Host hazards: pty host, remote server, and extension host
  share fate with the terminal. Death alone proves no cause.
- Local empirical bans stay in the repo
  where the evidence was observed.
- Do not carry named-command bans across
  repos without new local evidence.
- Prefer redirect plus capped tail, one heavy process at a time,
  and config pins over version probes.
- After a death, recover with git status --short,
  then check Terminal and Pty Host logs in the UI.

## Field notes from lived Codespaces use

- Paste is a lossy transport. Chunks can drop or merge,
  truncating paths, quotes, or redirect targets.
- Echo is not evidence. Verify landed state with wc -l,
  capped head or tail, and git status --short.
- Keep lines short. Omit redundant cd, avoid quotes
  where possible, one mutation per block.
- Diagnose before rerunning. A death or mangled paste
  may leave complete work under a wrong name.
- A bare continuation prompt means an unclosed quote.
  Ctrl+C, then retry shorter and quoteless.
- Local bans stay local. Record date and context;
  terminal death alone proves no cause.
- Devcontainer rebuild preserves the workspace.
  Verify git status --short after reconnecting.
- Prefer editor or agent file tools for multiline files.
  Terminal printf blocks are the fallback, split small.
- UI state is evidence. Screenshots explain dialogs,
  ports, and explorer state when output stops.

## Composition check

- Exactly one fenced block carries the action.
- Count backtick runs in the payload before sending.
- The outer fence is longer than the longest inner run.
- Triple-backtick payload requires a four-backtick wrapper.
- Verify quotes, brackets, braces, and fences close once.
- If it renders as fragments, stop, recompose, and chunk the write.

## Composition hardening

- Hard cap: 38 payload lines per block.
- Hard cap: 123 characters per line.
- Count lines and longest line first.
- Printf writes cap at 36 content lines.
- Combined envelope proven 2026-12-31:
- 36 content lines at 69 characters.
- 123 characters proven at 4 content lines.
- No regex literals in printf payloads.
- No nested quotes in printf payloads.
- No escapes beyond line continuation.
- Redesign code needing dense punctuation.
- Chunk writes at blank-line boundaries.
- Verify count and tail after each chunk.
- Garbled echo: stop, inspect landed state.
- Never rerun after garbled echo.
- Opaque encodings do not dodge caps.
- ed is not installed in this Codespace.
- Verified 2026-12-28. Do not use ed here.
- Check command -v before niche tools.
- Use sed, grep, printf chunks, or Python.

## SVG code block composition

- Never paste a literal opening svg tag.
- Transmission can strip that tag silently.
- Stripping can land placeholder text.
- Placeholder text corrupts source files.
- Put the opening tag on its own line.
- Construct that line, do not type it.
- Use printf octal escape for less-than.
- Append shape, indent adjusted to file:

  printf INDENT-ESCAPE-svg > /tmp/open.txt
  cat /tmp/open.txt >> target-file
- INDENT is the literal leading spaces.
- ESCAPE is backslash, zero, seven, four.
- Then printf attributes, one per line.
- Closing svg tag pastes safely as-is.
- Path and shape lines paste safely.
- Verify the landed line with od hex.
- Expect 3c 73 76 67 in the hex dump.
- Also verify wc and tail after writing.

- Insert shape for repairing landed files:
  printf INDENT-ESCAPE-svg > /tmp/open.txt
  sed -i START,ENDd target-file
  sed -i BEFOREr /tmp/open.txt target
- START END: placeholder line range.
- BEFORE: line above the placeholder.
- Test assertions: never type the tag.
- Build it: String.fromCharCode(60) + svg.
- Or assert viewBox and path data instead.
- Grep whole tree for STRIPPED after.
- Any hit means repair before testing.

## Helper scripts

- Author a new helper script whenever
  a task is repeated, fragile, dense,
  hard to verify, or easier to reuse
  as a named operation.
- Do not wait for permission to add a
  helper when the need is clear.
- Keep new helpers inside the current
  task scope and feature branch.
- Put every repo helper in scripts/.
  Name it by operation, not by task.
- Prefer an existing indexed helper
  whenever one fits the operation.
- Use helpers whenever appropriate
  instead of dense one-liner pipelines,
  repeated paste patterns, or ad hoc
  shell fragments.
- Helpers print results, usage on bad
  input, then stop for inspection.
- Reference helpers by path in blocks.
- Verify helper output before advancing,
  in the same block that creates it.
- Index every new helper in
  scripts/README.md in the same change.
- Existing: scripts/limits.mjs
- Existing: scripts/verify-file.mjs
- Existing: scripts/image.mjs
- Existing: scripts/edit.mjs

## Avoid garbling

- Garble signs: duplicated prompt,
  overwritten fragments, stuck quote.
- Paste once. Wait for full output.
- Never type while a block executes.
- One command per block when possible.
- Prefer helper scripts over pipelines.
- Shorter blocks after any garble.
- Drop to 6 content lines, 48 chars.
- Plain ASCII only. No tabs.
- Avoid backticks and dollar signs.
- Avoid exclamation marks in blocks.
- Avoid nested quotes and regex.
- Avoid angle brackets where possible.
- Set path variables in short blocks.
- Reuse variables, do not reassign.
- Split assignment from long writes.
- No trailing spaces. No extra blanks.
- Paste the block exactly once.
- Extra blank paste can rerun prompts.
- Long paths: shorten with variables.
- Dense punctuation: use a helper.
- Stuck quote prompt: press Ctrl-C.
- Then inspect landed state read-only.
- Never rerun a garbled write block.
- Compare line count and numbered tail.
- Repair only missing or wrong lines.
- Landed clean: advance, do not rewrite.
- Landed partial: append missing tail.
- Landed corrupt: replace exact range.
- Verify again after every repair.
- Record garble pattern in the skill.
- Repeated garble: shrink block size.
- Helper commands beat long writes.

## Edit and verify in one go

- scripts/edit.mjs edits and verifies
  affected range in one run.
- Modes: create, append, insert,
  replace, delete. Quoted heredoc.
- Marker SIGMA_MICROBIT_EOF sits alone.
- append FILE. create FILE.
- insert FILE AFTER. replace FILE A B.
- delete FILE A B, no input.
- Never split edit and verify turns.

## Dense punctuation garbles

- Heredoc quoting stops shell expansion.
  It does not stop paste garbling.
- Backticks garble. Dollar-brace garbles.
- Angle brackets garble in markup.
- Template literals are banned in blocks.
- Build markup with concatenation.
- Build risky chars from char codes.
- Prefer APIs over markup strings.
- Sharp composite beats SVG strings.
- One quoted attribute per line maximum.
- Never put two quoted attrs on one line.
- Markup lines stay under 40 chars.
- Icon markup is banned in blocks.
- Use CSS icons or existing assets.
- Split tags across lines, attrs alone.
- Closing bracket gets its own line.
- After garble, inspect landed lines.
- Repair by line number, never rerun.
- Edit and verify in one block.
- Never edit without same-block verification.
- Consider a helper before repeating a pattern.
- Create helpers for repeated operations.
- Index helpers in scripts/README.md.
- Update the index in the helper change.
- Name helpers by operation, not by task.
- Helpers print usage on bad input.
- Verify helper output in the creating block.
- Prefer indexed helpers over paste patterns.
