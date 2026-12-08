# STATE: current truth

_Last updated: 2026-12-08 by claude (first real backend run, gaps closed, deploy prep)_

## Phase

**Phases 0 to 3 are built and run on the Convex dev deployment. The public site is not up yet:** it waits on the owner's Vercel login (Q-18) and approval of the production deploy (Q-19). PR #2 is merged into `main`.

## What exists

- The template's app, unchanged except for the name and the home page text: sign-in (phone OTP, email + password with Resend verification), account pages, the operator admin dashboard (flag off), Better Auth inside Convex, phone OTP delivery (textbee / WhatsApp / Fast2SMS / console), rate limits, the UI kit and palette.
- CI workflow (`.github/workflows/ci.yml`), Vercel config (`vercel.json`, region `bom1`), Playwright setup (`tests/e2e/`).
- The template's docs in `docs/dev/`, and the Convex agent skills in `.agents/skills/` and `.claude/skills/`.
- Planning docs updated for the new stack: ADR-0012 (supersedes 0001, 0002, 0003, 0009), AGENTS.md, architecture, implementation, setup, prompts, subagents (`backend-engineer`, `web-engineer`, `qa-reviewer`).
- `MIGRATION_TASKS.md`: SvelteKit 3 review items inherited from the template (T-019).

## Visual design

In progress (ADR-0014). T-025 (calm style) is on `design/foundation`, awaiting approval. GurukulOS pages are still plain.

## What works

Checked on 2026-12-08:
- `npx convex dev --once` pushes schema and functions to dev (`handsome-tapir-683`, team `guccigang`); JEE syllabus seeded.
- One-off run on dev: phone sign-in (console OTP), profile, institute, batch, minor join, parent consent, timetable, attendance, content, announcement, fee and payment, question, test attempt, homework, doubt and reply, parent report link, data export.
- Pages opened at 360px in Chromium as owner and student without console errors or sideways scrolling.
- `pnpm check`, Convex type-check, `pnpm test` (41 tests), `pnpm build`.

Not checked: email sign-up (no Resend key), real SMS, Playwright specs, photo upload in a browser, the CSV import and key-correction forms in a browser.

Not built: i18n/Hindi, service worker, CSP, student CSV import (T-114), offline consent upload (T-116), question images, topic accuracy and time per question, email sending (T-115), optional models (T-310, T-311), backups (T-018), Phases 4 and 5, visual design. Backend tests are thin (T-022, T-024, T-313).

## Environments

| Environment | Site | Backend | Status |
| --- | --- | --- | --- |
| Local | localhost:5173 (`pnpm dev`) | `handsome-tapir-683` (team `guccigang`) | working |
| Staging | Vercel `<project>.vercel.app` from `main` | Convex project's production slot | Vercel not set up (Q-18) |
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
