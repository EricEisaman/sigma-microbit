# Scripts

Repo-local helpers for agent work in GitHub Codespaces. They keep command
payloads small, edits explicit, and verification output readable.

## Limits

`scripts/limits.mjs` is the source of truth:

- payload lines: 38
- content lines: 36
- line length: 123
- combined content lines: 36
- combined line length: 69
- heredoc marker: `SIGMA_MICROBIT_EOF`

Combined limits apply when one paste block carries more than one file or
more than one heredoc. Split the work instead of stretching a block.

## Edit

`scripts/edit.mjs` creates and edits text files inside the repo. It refuses
protected paths, hex files, binary content, CRLF content, empty payloads,
and direct `package-lock.json` edits.

```bash
node scripts/edit.mjs create path/to/file.txt
node scripts/edit.mjs append path/to/file.txt
node scripts/edit.mjs insert path/to/file.txt 12
node scripts/edit.mjs replace path/to/file.txt 12 18
node scripts/edit.mjs delete path/to/file.txt 12 18
```

Payload modes (`create`, `append`, `insert`, `replace`) read stdin from a
heredoc. Use the marker from `limits.mjs`. `delete` reads no payload.

Every edit reports file, mode, line counts, changed range, longest line,
limits, payload size, placeholder lines, stale-reference lines, and the
changed range with line numbers.

## Verify

```bash
node scripts/verify-file.mjs path/to/file.txt
node scripts/verify-file.mjs path/to/file.txt 24
```

The optional second argument is the tail length. Default is 12, maximum
is 100. Reports include bytes, lines, longest line, final newline, CRLF
count, trailing whitespace, tabs, placeholder lines, stale-reference
lines, limits, and the requested tail.

Placeholder findings exit nonzero. Other findings are report-only so a
human or agent can decide whether they matter in context.

## Verify agents

Run `node scripts/verify-agents.mjs` after changing .agents,
AGENTS.md, GLOSSARY.md, docs/agents, skills-lock.json, or scripts.

It checks skill frontmatter, agents/openai.yaml policy, ask-matt
slash references, stale reference text, required Sigma Microbit
terms, skills-lock coverage, and this index. Any failure exits nonzero.

## Image

```bash
node scripts/image.mjs query apps/sigma-microbit/public/favicon.svg
node scripts/image.mjs favicons
node scripts/image.mjs resize input.png output.png 640 360 contain
```

`query` prints format, dimensions, channels, alpha, color space, and
density when available.

`favicons` defaults to `apps/sigma-microbit/public/favicon.svg` and
writes `favicon-16x16.png`, `favicon-32x32.png`, and
`apple-touch-icon.png` into `apps/sigma-microbit/public`. Icons are
flattened on `#1e1b4b`. Optional arguments override source and output
directory.

`resize` requires explicit width and height. Fit defaults to `contain`;
allowed fits are `contain`, `cover`, `fill`, `inside`, and `outside`.
Output extensions are `.png`, `.jpg`, `.jpeg`, `.webp`, and `.avif`.
Existing resize outputs are refused. Delete or rename the old output
first when regeneration is intended.

## Rules

- Work on a `feature/my-feature` branch.
- Use one paste-ready command block at a time.
- Verify the changed range after every edit.
- Keep helper scripts customized for this repo.
- Do not edit generated output under `dist` or `build`.
- Edit `package.json`, then run `npm install`; never hand-edit the lockfile.
