# STATE: current truth

_Last updated: 2026-12-01 by claude (planning session)_

## Phase

**Phase 0 (Foundations), not started.** Planning docs are complete. No application code exists yet.

## What exists

- Planning and architecture docs (`docs/`), agent instructions (`AGENTS.md`), this memory folder.
- `.env.example` with every planned variable (all empty).
- No `apps/` or `packages/` yet; T-001 creates them.

## What works

- Nothing runnable yet.

## Environments

| Environment | Web | API | Database | Status |
| --- | --- | --- | --- | --- |
| Local | localhost:5173 | localhost:8787 | Supabase dev project or local Supabase CLI | not set up |
| Production | Cloudflare Pages | Render | Supabase prod project (Mumbai) | not created |

## Accounts and keys (owner)

See `docs/setup/owner-checklist.md`. Status of each item lives in `context/OPEN_QUESTIONS.md` (Q-1 onward). None are confirmed done as of this update.

## Key decisions already made

See `docs/decisions/`. In short:
- TypeScript pnpm monorepo
- React + Vite PWA
- Hono API on Node 24
- Supabase Postgres + Auth, with Drizzle
- Cloudflare R2 for files
- Postgres-based job queue (pg-boss)
- Anthropic Claude as the default AI (Gemini is banned for this product)
- Educator review queue for all AI output
- No automatic retraining
- GurukulOS never holds institute fees

## Versions

To be recorded by T-001 (Node, pnpm, React, Vite, Hono, Drizzle, Supabase JS).

## Related repos

- `AIZEN-Hado/classlyai` is the previous attempt (React/Express/Postgres). It is reference only; don't copy its code wholesale. Useful lesson: its short-answer grader was trained on two rubric points with synthetic labels, so it is only safe as "add credit" with a high threshold (0.90). The same rule applies here.
