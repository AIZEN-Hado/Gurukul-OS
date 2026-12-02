# Prompts: resuming work

## Resume (any agent, any model, any account)

Use this every time you open a new session after the first one, including after switching between Claude Code and Codex or changing accounts.

```text
Continue building GurukulOS in this repository.
Run `git pull`, then read AGENTS.md and follow its session protocol. Read context/STATE.md, context/HANDOFF.md and context/TASKS.md, and continue from the "Exact next step" in HANDOFF.
If HANDOFF names a branch, check it out first. If the previous session was cut off mid-task, verify what actually exists (run the tests) before continuing. Don't trust HANDOFF blindly.
Work through tasks in order. Test everything you change. Before you stop, update STATE, HANDOFF, LOG and TASKS, then commit. Ask me before pushing.
At the end, tell me in plain words what works now and what you need from me.
```

## Owner finished some setup

```text
I finished these items from docs/setup/owner-checklist.md: <e.g. Q-13 Convex, Q-6 Resend>. The values are set as Convex env vars (and in Vercel where noted). Don't ask me to paste them here.
Mark them resolved in context/OPEN_QUESTIONS.md, unblock the related tasks in context/TASKS.md, verify the connection works (without printing secrets), then continue with the next task.
```

## Focused task

```text
Read AGENTS.md and the context/ files, then do only task T-xxx from context/TASKS.md. Follow its acceptance criteria in docs/product/features.md. Open a PR when CI is green and complete the end-of-session steps.
```

## Health check (run every couple of weeks)

```text
Read AGENTS.md and context/. Without changing features, audit the repo:
- does context/STATE.md match reality?
- do all tests pass?
- are there secrets anywhere in git history (run gitleaks)?
- are any docs out of date with the code?
- are any dependencies vulnerable (pnpm audit)?
Fix small issues, list larger ones as new tasks in context/TASKS.md, and update the context files.
```
