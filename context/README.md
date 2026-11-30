# context/: the project's persistent memory

These files let any agent, on any model, laptop or account, continue the work without the earlier chat. They are the single source of truth for "where are we". If a file here disagrees with your memory of a conversation, the file wins.

| File | Purpose | How it changes |
| --- | --- | --- |
| `STATE.md` | Current truth: what exists, works, is deployed; versions; environments | Edit in place to stay true |
| `HANDOFF.md` | Last session's note to the next one: branch, stopping point, exact next step | Overwrite each session |
| `TASKS.md` | Backlog with IDs, status, dependencies, acceptance criteria | Update statuses; add tasks with new IDs; never reuse IDs |
| `LOG.md` | One short entry per session | Append only, newest at bottom |
| `OPEN_QUESTIONS.md` | Things only the owner can decide or do | Add `Q-n`; mark resolved with the answer |
| `GLOSSARY.md` | Domain words (batch, institute, draft…) | Add terms when introduced |

Rules:
- Keep these files short and factual. Design detail belongs in `docs/`; these files link to it.
- Never put secrets, student data or personal data here. The repo is public.
- Commit `context/` changes together with the work they describe, or as `chore(context): …`.
