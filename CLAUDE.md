# CLAUDE.md

All project instructions live in AGENTS.md so that every agent (Claude, Codex, Cursor, Gemini CLI) follows the same rules. Read it fully before doing anything.

@AGENTS.md

Claude-specific notes:
- Follow the session protocol in AGENTS.md section 1. Before you stop, update `context/STATE.md`, `context/HANDOFF.md`, `context/LOG.md` and `context/TASKS.md`, then commit and push. Do this even if the owner only asked for a small change.
- If you use subagents, they must follow AGENTS.md too. Only the main session writes to `context/`.
