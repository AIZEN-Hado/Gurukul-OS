# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-01
- Agent: claude (planning, cloud session)
- Branch: `main`

## What I did

- Wrote the full planning set (product, architecture, compliance, roadmap, owner checklist, ADRs, memory system).
- Then updated it to the owner's final direction:
  - **ADR-0010:** GurukulOS helps teachers, not students. No student-facing AI. Smart features use rules, SQL and Postgres search. Reused classlyai models and an LLM are optional and off by default. Phase 3 is now "Teacher tools" (doubt inbox, answer bank, homework and checking, signals, next-class brief, template reports). Phase 4 is "Measure, then decide".
  - **ADR-0011:** a universal privacy core (`docs/compliance/privacy-core.md`) plus regional modules. India DPDP (`dpdp.md`) is the first module. Never hard-code a country or a minor age; read the compliance profile.

## Where I stopped

Docs are pushed. No code exists.

## Exact next step

Start **T-001** in `context/TASKS.md` (scaffold the monorepo). T-001 to T-008 need no owner accounts. T-009 (deploy) needs Q-1, Q-3 and Q-4.

## Commands to verify

None yet. After T-001: `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

## Gotchas

- The repo is **public**. Never commit `.env` or any key.
- Don't build any student-facing AI. If you're tempted to add a model, check ADR-0010 first: rules and SQL come first.
- No AI co-author or session trailers in commits or PRs.
- Supabase's newer API keys are called **publishable** and **secret** (formerly anon and service_role).
