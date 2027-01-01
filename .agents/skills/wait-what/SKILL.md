---
name: wait-what
description: Re-pitch the last message in plain English with the context that was missing.
disable-model-invocation: true
---

Use this inside any conversation or skill when the previous
message did not land. Do not restart the task, defend the
wording, or repeat the same pitch louder.

1. Identify the exact claim, decision, or request the user is
   reacting to. If it is ambiguous, state your best reading
   of it. Do not interrogate the user first.
2. Supply the missing context: what led here, what the terms
   mean, what changes, and what stays the same.
3. Use plain English and GLOSSARY.md vocabulary. Define any
   unavoidable jargon where it first appears.
4. Make it concrete with one small example, a before and
   after, or the exact next action. Show, do not summarize.
5. End by restating the decision or question now in front of
   the user, with your recommended answer when one exists.

Keep the re-pitch shorter than the original unless the missing
context truly needs room. Do not create docs, tickets, issues,
or code while correcting the message. Once the user confirms
it landed, resume the interrupted flow at the same point.
