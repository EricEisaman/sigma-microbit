---
name: teach
description: Teach a concept over multiple sessions using the current directory as a stateful workspace.
disable-model-invocation: true
---

Teach one concept across sessions. The current directory is
the workspace, so learning state survives context clearing.

## Resume or set up

- Look for existing learning state first. Resume from it
  instead of restarting the course.
- If none exists, confirm the location. Default to learning/
  in the current directory.
- Record the mission: concept, why it matters, current level,
  evidence of success, and session cadence.

State files are mission.md, progress.md, lessons/, and reference/.
Update them every session with dated evidence of what the learner proved, not what the agent explained.

## Each session

1. Start with retrieval. Ask the learner to recall or apply
   the previous lesson before reteaching anything.
2. Teach one new concept with a worked example, grounded in
   primary sources or code. Use GLOSSARY.md vocabulary here.
3. Give practice with feedback. Prefer prediction, debugging,
   and small builds over rereading explanations.
4. Correct misconceptions explicitly and record them in
   progress.md with the evidence that resolved them.
5. Close with a summary, open questions, and the next lesson.

Keep exercises throwaway unless the user asks for a product change.
Teaching is not implement: do not land code, file tickets, or widen into a spec while a lesson is running.
