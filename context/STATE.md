# STATE: current truth

_Last updated: 2026-12-02 by claude (stack switch to the owner's template, T-011)_

## Phase

**Phase 0 (Foundations), in progress.** The owner's SvelteKit + Convex + Better Auth template is in the repo and renamed GurukulOS (ADR-0012). No GurukulOS features exist yet. No Convex deployment is connected yet (Q-13).

## What exists

- The template's app, unchanged except for the name and the home page text: sign-in (phone OTP, email + password with Resend verification), account pages, the operator admin dashboard (flag off), Better Auth inside Convex, phone OTP delivery (textbee / WhatsApp / Fast2SMS / console), rate limits, the UI kit and palette.
- CI workflow (`.github/workflows/ci.yml`), Vercel config (`vercel.json`, region `bom1`), Playwright setup (`tests/e2e/`).
- The template's docs in `docs/dev/`, and the Convex agent skills in `.agents/skills/` and `.claude/skills/`.
- Planning docs updated for the new stack: ADR-0012 (supersedes 0001, 0002, 0003, 0009), AGENTS.md, architecture, implementation, setup, prompts, subagents (`backend-engineer`, `web-engineer`, `qa-reviewer`).
- `MIGRATION_TASKS.md`: SvelteKit 3 review items inherited from the template (T-019).

## Built (not run against a real deployment)

Phase 1 (institutes, members, invites, batches, enrolment and consent, timetable, attendance, content, announcements, fees, data rights, audit log) and most of Phase 2 (questions, tests, attempts, grading, results), as Convex functions plus plain Svelte pages under `src/routes/`. See TASKS for what is partial.

## What works

Checked on 2026-12-02 on branch `feat/sveltekit-convex-stack`, with placeholder `PUBLIC_CONVEX_*` values:
- `npx tsc -p src/convex --noEmit`: 0 errors
- `pnpm check`: 0 errors, 0 warnings
- `pnpm test`: 3 files, 31 tests passed (the template's OTP tests)
- `pnpm build`: succeeds

Not yet run: anything against a real Convex deployment (sign-in, `npx convex dev`), Playwright, CI on GitHub.

## Environments

| Environment | Site | Backend | Status |
| --- | --- | --- | --- |
| Local | localhost:5173 (`pnpm dev`) | owner's Convex dev deployment | not created (Q-13) |
| Staging | Vercel `<project>.vercel.app` from `main` | Convex project's production slot | not created (Q-14, Q-15) |
| Production | Vercel on the owner's domain | a separate Convex project | later |

## Accounts and keys (owner)

See `docs/setup/owner-checklist.md`. Status of each item lives in `context/OPEN_QUESTIONS.md`. Q-1, Q-3 and Q-4 are dropped; Q-13 to Q-17 are new. None are confirmed done.

## Sign-in configuration

`src/convex/auth.constants.ts`: `providers: { password: true, phoneOTP: true }`, `sendEmails: true`, `brandName: 'GurukulOS'`. `organizations` and `admin` are off. OTP SMS sender id example: `GURUKU`.

## Key decisions already made

See `docs/decisions/`. In short:
- **ADR-0012:** the owner's SvelteKit + Convex + Better Auth template, hosted on Vercel (Mumbai) + Convex. One app, not a monorepo. Convex functions replace the API server; the scheduler and crons replace pg-boss; Convex storage replaces R2; Convex search indexes replace `pg_trgm`.
- **Teacher-first, rules-first (ADR-0010):** no student-facing AI. Reused classlyai models (Layer 2) and an LLM (Layer 3) are optional and off by default. If an LLM is ever used, never Gemini (ADR-0004).
- **Universal privacy core plus regional modules (ADR-0011):** India DPDP is the first module. The minor age and other rules come from a per-country compliance profile.
- No automatic retraining (ADR-0006). GurukulOS never holds institute fees (ADR-0007). PWA, not native apps (ADR-0008).

## Versions

From `package.json` / installed: pnpm 12.9.0, Node 24 (CI), SvelteKit 3.1.1, Svelte 5.57.3, Convex 1.49.0, Better Auth 1.6.16, `@convex-dev/better-auth` 0.12.5, Tailwind CSS 4.3, Bits UI 2.20, Vite 8.3.5, TypeScript 6.0.3, Vitest 5.1, Playwright 1.64.1.

## Related repos

- `sveltekit-convex-auth-template` (the owner's template). Improvements meant for every app go there first. GurukulOS was copied from its local working copy on 2026-12-02.
- `AIZEN-Hado/classlyai` is the previous attempt (React/Express/Postgres). It is reference only; don't copy its code wholesale. Useful lesson: its short-answer grader was trained on two rubric points with synthetic labels, so it is only safe as "add credit" with a high threshold (0.90). The same rule applies here.
