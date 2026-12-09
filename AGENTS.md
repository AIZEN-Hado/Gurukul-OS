<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`src/convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->

# AGENTS.md: start here

This file is the entry point for every AI coding agent working on GurukulOS: Claude Code, Codex, Cursor, Gemini CLI, Copilot, or any other. `CLAUDE.md` and `GEMINI.md` point here. Read this whole file before doing anything else.

GurukulOS is an operating system for independent educators and coaching institutes, anywhere in the world. Educators run batches, schedules, attendance, content, homework, tests, doubts and fees in one place. **It helps teachers, not students:** there is no student-facing AI. Smart features (doubt grouping, answer-bank suggestions, next-class briefs, student signals) are built with rules, database queries and algorithms first (ADR-0010). Our own small models and an optional LLM are add-ons, off by default.

The first real customer is a JEE coaching institute in India. Most of its students are 16 or 17, so **this is a product used by minors**, and that shapes many rules below. India's DPDP Act is a regional module on top of a universal privacy core (ADR-0011).

**Stack (ADR-0012):** the owner's SvelteKit + Convex + Better Auth template. SvelteKit 3 + Svelte 5 (runes) + TypeScript, Convex (database, functions, file storage, scheduler, realtime), Better Auth inside Convex (phone OTP for Indian mobiles, email + password with Resend verification), Tailwind CSS 4 + Bits UI with the template palette, pnpm, Vercel (Mumbai) + Convex cloud. The owner's stack wins over anything older in these docs: if a doc still mentions React, Hono, Supabase, Postgres, Drizzle, pg-boss or R2, it is out of date; follow ADR-0012 and fix the doc.

## 1. Session protocol (mandatory)

Work moves between agents, models, laptops and accounts. Nothing important may live only in a chat. The repository is the memory.

### At the start of every session

1. `git pull` (or `git fetch` and check out the branch named in `context/HANDOFF.md`).
2. Read, in this order:
   1. this file
   2. `context/STATE.md`: where the project is
   3. `context/HANDOFF.md`: what the last session did and the exact next step
   4. `context/TASKS.md`: the backlog
3. Pick a task:
   - Continue the `in_progress` task named in HANDOFF, or take the first `ready` task in TASKS whose dependencies are `done`.
   - If the owner gave you a specific instruction this session, that comes first.
4. Read only the docs that the task links to. `docs/README.md` maps all docs. Before touching Convex code, read `src/convex/_generated/ai/guidelines.md`.
5. In `context/TASKS.md`, set the task to `in_progress` with your agent name and date. Example: `in_progress (codex, 2026-12-02)`.

### While working

- Do one task at a time. Keep commits small and use Conventional Commits (see `docs/implementation/conventions.md`). Don't add AI co-author or session trailers to commits or PRs; the owner is the sole author.
- When you choose between real alternatives (a library, a schema shape, a pattern), write an ADR in `docs/decisions/` (template in `docs/decisions/README.md`). Never silently contradict an accepted ADR. Write a superseding ADR instead.
- If you're blocked on the owner (a key, an account, a decision):
  1. Add it to `context/OPEN_QUESTIONS.md`.
  2. Mark the task `blocked: Q-n`.
  3. Move to the next unblocked task.
  4. Never invent credentials or fake an integration so it looks finished.
- If you find work that isn't in TASKS, add it with the next free ID rather than doing it silently.

### Before you stop

Do this at the end of the session, when your context is running low, or roughly every hour of work:

1. Update `context/STATE.md` so it is true now: what exists, what works, what is deployed, versions.
2. Overwrite `context/HANDOFF.md` using its template:
   - what you did
   - the branch
   - where you stopped
   - the exact next step
   - commands to verify
   - gotchas
3. Append one entry to `context/LOG.md`. Newest goes at the bottom, and the file is append-only.
4. Update task statuses in `context/TASKS.md`.
5. Commit with a message like `chore(context): handoff after T-104` and push.

If you are cut off mid-task, the next agent must be able to continue from these files alone. Write them for a stranger.

## 2. Hard rules

1. **Secrets never enter the repository.** This repo is **public**. Server secrets (`BETTER_AUTH_SECRET`, `RESEND_API_KEY`, OTP channel keys, LLM keys) live in **Convex env vars** (`npx convex env set NAME value`). Deploy settings live in Vercel and GitHub. `.env.local` (git-ignored, written by `npx convex dev`) holds only the deployment name and public URLs. Never print secrets in logs, commits, PRs or chat. `.env.example` lists the local variables and names every Convex variable. When you add a variable, add it there and to `docs/setup/owner-checklist.md`.
2. **Teacher-first, rules-first (ADR-0010).** No student-facing AI chat, solver or answer generator. Build every smart feature with rules, indexed Convex queries, search indexes and algorithms first. Our own models (Layer 2) and an LLM (Layer 3) are optional, off by default, and need data showing the rules fail. Nothing from a model reaches a student or parent without an educator approving it.
3. **If an LLM is ever used (Layer 3): never the Gemini API.** Its terms forbid services "likely to be accessed by individuals under the age of 18" (ADR-0004). Use Anthropic or OpenAI through the provider abstraction, with their minors safeguards.
4. **Minimise personal data leaving our servers.** Strip names, emails, phone numbers and IDs before any external call (a scrubber in `src/convex/model/ai/`, with unit tests). Layer 2 models run on CPU we control, with no external call.
5. **Tenant isolation is absolute.**
   - Every tenant table has `instituteId: v.id("institutes")` and an index that starts with `instituteId`.
   - Every public query, mutation and action that touches institute data first calls **one access guard** (`src/convex/model/access.ts`, built in T-015). The guard derives the user on the server and checks the membership and role. Never accept a `userId`, role or email argument for authorization.
   - Data from another institute is reported as **not found**, never as forbidden, so its existence doesn't leak.
   - Every new function gets a cross-tenant `convex-test` test: a member of institute A asking for B's data gets "not found".
6. **Privacy by design, universal core plus regional modules (ADR-0011).**
   - Consent is per purpose (service, AI improvement, communications).
   - Minors need a guardian consent path. The minor age comes from the institute's compliance profile; never hard-code a country or an age.
   - No third-party trackers or ad pixels anywhere.
   - Keep the audit log for at least the profile minimum (1 year). It is insert-only: only `model/audit.ts` writes it, and no function updates or deletes rows.
   - Data export and erasure must work.
   - Core: `docs/compliance/privacy-core.md`. India: `docs/compliance/dpdp.md`.
7. **No automatic model retraining or deployment.** Training is offline and manual. A new model ships only after it beats the current one on a frozen held-out set and the owner approves it (ADR-0006).
8. **Money is stored as integer minor units** (paise or cents) with a currency code. GurukulOS never holds or pools institute fees (ADR-0007).
9. **Tests come with the change.** CI (`pnpm check`, Convex type-check, `pnpm test`, `pnpm build`) must be green before merge. Don't disable or skip a failing test to get green; fix it or report it in HANDOFF. **Only real tests:** each must be able to fail when the behaviour it guards breaks. No tests that restate a table, a string or static data, and nothing tested twice across Vitest and Playwright.
10. **Don't push directly to `main`.** Branch, open a PR, wait for green CI, then squash-merge. Context-only changes may go straight to `main`.
11. **Stay inside the budget.** The target is under $30 a month total. Don't add a paid service, a new vendor, a second database or a queue service without an ADR and an owner entry in OPEN_QUESTIONS. Use what Convex already gives (scheduler, crons, storage, search, the rate limiter component) first.
12. **Simple beats clever.** Write the smallest clean code that meets the acceptance criteria. No speculative abstractions, layers or features. If 100 lines are enough, don't write 1,000. See `docs/implementation/conventions.md` (Simplicity first).
13. **Production is off limits unless the owner asks in this session:** no `--prod` Convex commands, no `npx convex deploy`, no data imports. Once real data exists, take a backup (`npx convex export`) before any migration.

## 3. Where things are

```
AGENTS.md              this file (canonical agent instructions)
CLAUDE.md, GEMINI.md   pointers to this file
README.md              human overview
.env.example           local variables, and the list of Convex env vars
context/               persistent memory: STATE, HANDOFF, TASKS, LOG, OPEN_QUESTIONS, GLOSSARY
docs/README.md         map of all docs
docs/product/          vision, features (with acceptance criteria), user flows
docs/architecture/     overview, tech stack, data model, backend functions, AI system, security
docs/compliance/       privacy core (universal) + regional modules (India DPDP)
docs/implementation/   roadmap, conventions, testing, deployment
docs/setup/            owner checklist (accounts and keys), local development
docs/decisions/        ADRs
docs/dev/              the template's developer docs: auth, phone OTP, email, deployment, testing
docs/prompts/          prompts the owner pastes to start or resume an agent (claude-team.md = lead + 3 subagents)
.claude/agents/        Claude Code subagents: backend-engineer, web-engineer, qa-reviewer
.agents/skills/        Convex agent skills (.claude/skills/ holds the same skills for Claude Code)
src/convex/            backend: schema.ts, one folder per feature, model/ for shared server logic
  auth.ts, auth.constants.ts   Better Auth setup and sign-in feature flags (template)
  otp/ email.ts                phone OTP and Resend email (template)
  users/ admin/ organizations/ betterAuth/   template functions; keep, don't rewrite
  _generated/                  generated by `npx convex dev`; never edit by hand
src/lib/               UI: ui/ + primitives/ (shared kit), auth/ users/ admin/ (template), one folder per feature
src/routes/            pages; (auth)/ sign-in, account/, admin/, api/auth proxy (template)
src/themes/palette.css the only place colours are defined
tests/e2e/             Playwright, run against the dev deployment only
ml/                    offline Python retraining scripts (Phase 4; doesn't exist yet)
```

Put GurukulOS features in their own folders (`src/convex/<feature>/`, `src/lib/<feature>/`), not inside the template's folders. The template code came from a jsrepo registry (`jsrepo.config.ts`); re-pulling it can overwrite edits.

## 4. Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | install (pnpm only; version pinned in `package.json`) |
| `npx convex dev` | sync `src/convex` to your dev deployment and regenerate `_generated/`; keep it running |
| `pnpm dev` | SvelteKit on http://localhost:5173 |
| `pnpm check` | type-check Svelte + TS (must be 0 errors) |
| `npx tsc -p src/convex --noEmit` | type-check the Convex functions |
| `pnpm test` | Vitest (`*.test.ts` next to the code, with `convex-test`) |
| `pnpm test:e2e` | Playwright in `tests/e2e` against the **dev** deployment (not in CI; `docs/dev/09-testing.md`) |
| `pnpm build` | production build |

Convex ignores file names with more than one dot, so `foo.test.ts` is never deployed. Tests and the build need `PUBLIC_CONVEX_URL` and `PUBLIC_CONVEX_SITE_URL` (any value works; `.env.local` has real ones). Run each check once before saying something is done; don't rerun checks that passed.

New Convex files only appear in `api.*` types after `npx convex dev` (or `npx convex codegen`) has run against a deployment, so add backend functions only once a dev deployment exists (T-013).

## 5. Code conventions (from the template)

**UI (owner, 2026-12-09): the blackboard and the register (ADR-0015, supersedes ADR-0014).** The board green surface (`bg-board`, `text-chalk`) is the one bold element: app bar, institute navigation, landing hero, sign-in panel, test bar. Everything else is white sheets on chalk-paper grey, 1px borders, no hard shadows (`shadow-float` only on floating layers). Marigold (`secondary`) marks the one thing on a screen to notice. Headings use the display face automatically (Anek Latin, `--font-display`); body text is the system font.

**Plain HTML is styled for you.** Inside `main`, plain headings, lists, tables, forms, buttons and `role="alert"`/`role="status"` paragraphs get the house look from `src/app.css` (the register). So a simple page is just HTML plus its own layout rules: `<li><a>Name</a> <small>details</small></li>` makes a two-line row, a form's `type="submit"` button is the main action, radio options become tap chips, `<Pill>` shows a status. Don't join details with ` · `; write them as a short phrase in `<small>`. A page or component with its own design puts `data-designed` on its root, and the register stops there.

Write component CSS the way the owner's webapp does:

- one `<style lang="postcss">` per component, starting with `@reference 'src/app.css';`
- **one root selector written as element + class** (`section.batches`, `form.join`), with every other rule nested inside it
- short `@apply` lines
- never name a class after a Tailwind utility (`title`, `grid`, `panel`, `block`, `rail`): Tailwind would apply the utility to it
- elements a Bits UI component renders go in a `:global { ... }` block

- **Formatting is 2 spaces and double quotes** (`.prettierrc`). Some template files still use tabs and single quotes; keep a file's existing style for small edits and never reformat files you aren't changing. New and rewritten files use the `.prettierrc` style.
- **The UI uses the GurukulOS palette and Bits UI.** Colours come from `src/themes/palette.css` only: layers `background` (darkest) < `midground` < `foreground` (lightest), plus `text`, `text-muted`, `primary`, `secondary`, `on-secondary`, `danger`, `warning`, `success`, `info`, `border`, and the board colours `board`, `board-raised`, `chalk`, `chalk-muted`. Never reorder the layers. Light only: there is no dark mode. Build screens from `src/lib/ui` and the Bits wrappers in `src/lib/primitives/ui`. Borders are never black and there are no hard shadows: use the `edge`, `edge-flat` and `edge-press` utilities in `src/app.css` and set `--fill` to the element's own background.
- **Skeleton's class and colour names are gone** (`btn`, `preset-*`, `surface-*-*`, `h1`-`h6`, `badge`, `card`, `input`, ...). Use `src/lib/ui` components first. For elements that can't be one (triggers, links, native controls) `src/app.css` has `button`, `tone-*`, `tag`, `panel`, `control`, `field-label`, `data-table`, `bone`.
- **No long Tailwind class lists inline.** Give the element a short semantic class and put the Tailwind in the component's `<style lang="postcss">` block with `@reference 'src/app.css';` and `@apply`. One or two layout utilities in markup are fine.
- **Routes are private by default.** Add a route to `isPublic` in `src/hooks.server.ts` only if it is meant for signed-out visitors. A private page opened by client-side navigation also calls `useRequireSignIn()` (`src/lib/auth/requireSignIn.svelte.ts`). Route checks are UX; the Convex function check is security.
- **Bounded reads through indexes.** `.withIndex(...)` and `.take(n)` or `.paginate()`, never `.filter` scans or `.collect()` on tables that grow.
- **Phone first.** Every screen works at 360px wide on a cheap Android phone over slow 4G, and on desktop. Loading, empty and error states everywhere.
- **All user-facing text will go through i18n** (`src/lib/i18n/`, T-021, not built yet) so Hindi can be added.
- **India specifics.** Phone sign-in is `+91` OTP. In dev use the `console` channel (`OTP_ALLOW_CONSOLE=true`, never in production): the code appears in `npx convex logs`. Phone-only users have a placeholder `...@phone.invalid` email; never mail it (`src/convex/email.ts` skips them). Until a domain is verified in Resend, mail only reaches the Resend account owner.

## 6. Skills

Skills live in `.agents/skills/<name>/`; `.claude/skills/<name>` holds the same skills for Claude Code. The `convex-*` skills are Convex's own agent skills (schema design, auth, crons, migrations, tests, deploy checks). To add a project skill, copy `.agents/skill-template/` to `.agents/skills/<name>/`, add it under `.claude/skills/` too, and fill it in.

## 7. How to talk to the owner

- The owner is a solo founder, not always technical in the moment. In HANDOFF and PRs, write plainly: what changed, what they need to do, what's next.
- Anything the owner must do (create an account, set a key, sign something) goes in `context/OPEN_QUESTIONS.md` with exact steps or a link to `docs/setup/owner-checklist.md`.
- Commands that need a login prompt (the first `npx convex dev`) can't run in an agent's shell. Give the owner the exact command to run themselves.
- Ask before sending email to real people or changing env vars on a shared deployment.
- Never claim something works unless you ran it. Say what you ran and what you didn't.
