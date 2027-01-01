# Triage Labels

Canonical triage roles map to these exact label strings in
EricEisaman/sigma-microbit. Skills must use the tracker label,
not invent synonyms.

| Canonical role  | Tracker label   | Meaning                                  |
| --------------- | --------------- | ---------------------------------------- |
| needs-triage    | needs-triage    | Maintainer needs to evaluate this issue  |
| needs-info      | needs-info      | Waiting on reporter for more information |
| ready-for-agent | ready-for-agent | Fully specified and agent-grabbable      |
| ready-for-human | ready-for-human | Requires human judgment or action        |
| wontfix         | wontfix         | Will not be actioned                     |

## Rules

- Apply ready-for-agent only when the spec or ticket is fully
  specified, acceptance criteria are testable, and blockers
  are declared.
- Use ready-for-human for product decisions, Physical-Device
  Test gates, credentials, or upstream judgment calls.
- Use needs-info when the reporter must supply missing facts.
  State the exact questions. Do not park vague issues there.
- Use wontfix only with a closing rationale in the issue.
- Never create or apply these labels in upstream trackers for
  Sigma Microbit work.
