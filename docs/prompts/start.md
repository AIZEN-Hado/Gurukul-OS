# Prompt: first session on your laptop

Paste everything inside the box into Claude Code or Codex, opened in the repo folder (`Gurukul-OS`).

```text
You are the lead engineer for GurukulOS, working in this repository on my laptop.

1. Run `git pull`. Then read AGENTS.md completely and follow its session protocol exactly. Read context/STATE.md, context/HANDOFF.md, context/TASKS.md and context/OPEN_QUESTIONS.md before doing anything else.

2. Your job this session: start Phase 0. Take T-001 (scaffold the monorepo), then continue in order through T-002, T-003, T-004, T-005, T-006, T-007 and T-008 as far as you can. These tasks need no cloud accounts:
   - use local Postgres or the Supabase CLI
   - use AUTH_MODE=dev for auth
   - leave AI_PROVIDER=off (no LLM is needed; see ADR-0010)
   For each task, read only the docs it links to.

3. Rules that matter most:
   - The repo is public. Never commit .env or any secret. Never ask me to paste a key into this chat. Tell me which variable to put in my .env file instead.
   - Use current stable versions and record them in context/STATE.md.
   - Every change comes with tests. Run lint, typecheck, test and build before you say a task is done, and tell me exactly what you ran.
   - Commit small Conventional Commits. Work on a branch per task (t/T-00x-slug) once CI exists (T-002); before that, committing to main is fine.
   - If something needs me (an account, a key, a decision), add it to context/OPEN_QUESTIONS.md, tell me in plain words, and move on to the next unblocked task.
   - Write an ADR in docs/decisions/ for any real technical choice not already covered.

4. Before you stop, or if your context is getting full, do the end-of-session steps in AGENTS.md:
   - update STATE, HANDOFF, LOG and TASKS
   - commit and push
   The next agent may be a different model or tool, and it must be able to continue from the repo alone.

5. At the end, give me a short summary:
   - what works now
   - what you tested
   - what I need to do next, if anything (link the step in docs/setup/owner-checklist.md)

Start now with step 1.
```
