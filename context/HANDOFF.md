# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-01
- Agent: claude (planning, cloud session)
- Branch: `main`

## What I did

- Researched and wrote the full planning set: product, architecture, AI system, DPDP compliance, roadmap, conventions, testing, deployment, owner checklist, ADRs, and this memory system.
- Verified two facts that changed the plan:
  1. Gemini API terms forbid products likely to be used by under-18s, so Claude Haiku 5.5 is the default model (ADR-0004).
  2. DPDP's core duties apply from 13 May 2027 (`docs/compliance/dpdp.md`).

## Where I stopped

Docs are pushed. No code exists.

## Exact next step

Start **T-001** in `context/TASKS.md` (scaffold the monorepo). T-001 to T-008 need no owner accounts, so start immediately even if the owner hasn't finished the checklist. T-009 (deploy) needs the owner's Supabase, Render and Cloudflare accounts (Q-1 to Q-4).

## Commands to verify

None yet. After T-001 these should pass: `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

## Gotchas

- The repo is **public**. Never commit `.env` or any key.
- Use current stable versions at scaffold time and record them in `context/STATE.md`. The docs avoid pinning exact versions on purpose.
- Supabase's newer API keys are called **publishable** and **secret** (formerly anon and service_role). Support whichever the owner's project shows.
