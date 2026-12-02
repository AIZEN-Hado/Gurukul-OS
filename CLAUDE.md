<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`src/convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->

# CLAUDE.md

All project instructions live in AGENTS.md so that every agent (Claude, Codex, Cursor, Gemini CLI) follows the same rules. Read it fully before doing anything. The Convex block above is managed by `npx convex ai-files`; leave it as is.

@AGENTS.md

Claude-specific notes:
- Follow the session protocol in AGENTS.md section 1. Before you stop, update `context/STATE.md`, `context/HANDOFF.md`, `context/LOG.md` and `context/TASKS.md`, then commit. Push only when the owner says so in this session. Do this even if the owner only asked for a small change.
- If you use subagents, they must follow AGENTS.md too. Only the main session writes to `context/`.
