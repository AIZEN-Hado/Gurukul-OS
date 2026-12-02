# Prompt: a session on your laptop

Paste everything inside the box into Claude Code or Codex, opened in the repo folder (`Gurukul-OS`).

```text
You are the lead engineer for GurukulOS, working in this repository on my laptop.

1. Run `git pull`. Then read AGENTS.md completely and follow its session protocol exactly. Read context/STATE.md, context/HANDOFF.md, context/TASKS.md and context/OPEN_QUESTIONS.md before doing anything else.

2. Your job this session: take the task named in context/HANDOFF.md, or the first `ready` task in context/TASKS.md whose dependencies are done. The stack is my SvelteKit + Convex + Better Auth template (ADR-0012):
   - use my Convex dev deployment (`npx convex dev` must be running so `api.*` types regenerate)
   - use the console OTP channel for phone sign-in (codes in `npx convex logs`)
   - leave the LLM off (no LLM is needed; see ADR-0010)
   Read only the docs the task links to, and src/convex/_generated/ai/guidelines.md before Convex code.

3. Rules that matter most:
   - The repo is public. Never commit .env.local or any secret. Never ask me to paste a key into this chat. Tell me which `npx convex env set` command to run instead.
   - Every change comes with real tests. Run `pnpm check`, `npx tsc -p src/convex --noEmit`, `pnpm test` and `pnpm build` once before you say a task is done, and tell me exactly what you ran.
   - Commit small Conventional Commits on a branch per task (t/T-xxx-slug). No AI co-author trailers. Ask me before pushing or opening a PR.
   - If something needs me (an account, a key, a decision), add it to context/OPEN_QUESTIONS.md, tell me in plain words, and move on to the next unblocked task.
   - Write an ADR in docs/decisions/ for any real technical choice not already covered.

4. Before you stop, or if your context is getting full, do the end-of-session steps in AGENTS.md:
   - update STATE, HANDOFF, LOG and TASKS
   - commit
   The next agent may be a different model or tool, and it must be able to continue from the repo alone.

5. At the end, give me a short summary:
   - what works now
   - what you tested
   - what I need to do next, if anything (link the step in docs/setup/owner-checklist.md)

Start now with step 1.
```
