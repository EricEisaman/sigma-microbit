---
name: to-questionnaire
description: Turn a knowledge gap held by someone else into a focused questionnaire they can answer.
disable-model-invocation: true
---

Use this when the blocking knowledge sits with someone else,
not in the user's head or the codebase. The output is a
questionnaire that person can answer without a meeting.

## Interview the sender

Interview the user about the send, not the subject:

- Who receives it, and what do they uniquely know?
- What decision or spec will their answers unblock?
- What context do they already have, and what must be stated?
- What format, deadline, and return path fit the recipient?
- What is sensitive, settled, or out of scope to ask about?

Do not ask the recipient anything the user, repo, docs, or
primary sources can already answer. Research those first.

## Write the questionnaire

- Open with purpose, decision at stake, and return path.
- Group questions by topic. Ask one thing per question.
- Say why each question matters and what a useful answer
  includes: an example, limit, date, or named owner.
- Offer choices only when the real options are known. Always
  leave room for an answer outside the choices.
- Use GLOSSARY.md vocabulary when the send concerns this repo.
- Close by asking what the questionnaire failed to ask.

Present the draft for approval. Do not send it, file it as an
issue, or save it to the repo unless the user explicitly asks. Returned answers feed grill-with-docs or to-spec.
