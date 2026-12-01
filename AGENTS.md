# AGENTS.md: start here

This file is the entry point for every AI coding agent working on GurukulOS: Claude Code, Codex, Cursor, Gemini CLI, Copilot, or any other. `CLAUDE.md` and `GEMINI.md` point here. Read this whole file before doing anything else.

GurukulOS is an operating system for independent educators and coaching institutes, anywhere in the world. Educators run batches, schedules, attendance, content, homework, tests, doubts and fees in one place. **It helps teachers, not students:** there is no student-facing AI. Smart features (doubt grouping, answer-bank suggestions, next-class briefs, student signals) are built with rules, SQL and algorithms first (ADR-0010). Our own small models and an optional LLM are add-ons, off by default.

The first real customer is a JEE coaching institute in India. Most of its students are 16 or 17, so **this is a product used by minors**, and that shapes many rules below. India's DPDP Act is a regional module on top of a universal privacy core (ADR-0011).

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
4. Read only the docs that the task links to. `docs/README.md` maps all docs.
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

1. **Secrets never enter the repository.** This repo is **public**. Real values go in `.env` files, which are git-ignored, and in the hosting dashboards. Never print secrets in logs, commits, PRs or chat. `.env.example` lists every variable with an empty value. When you add a variable, add it there and to `docs/setup/owner-checklist.md`.
2. **Teacher-first, rules-first (ADR-0010).** No student-facing AI chat, solver or answer generator. Build every smart feature with rules, SQL, Postgres search and algorithms first. Our own models (Layer 2) and an LLM (Layer 3) are optional, off by default, and need data showing the rules fail. Nothing from a model reaches a student or parent without an educator approving it.
3. **If an LLM is ever used (Layer 3): never the Gemini API.** Its terms forbid services "likely to be accessed by individuals under the age of 18" (ADR-0004). Use Anthropic or OpenAI through the provider abstraction, with their minors safeguards.
4. **Minimise personal data leaving our servers.** Strip names, emails, phone numbers and IDs before any external call (`packages/ai` scrubber, with unit tests). Layer 2 models run on our own CPU.
5. **Tenant isolation is absolute.**
   - Every tenant table has `institute_id`.
   - Every query goes through a repository function that requires `instituteId`.
   - Every new endpoint gets a cross-tenant test: a user from institute A asking for B's data gets a 404.
6. **Privacy by design, universal core plus regional modules (ADR-0011).**
   - Consent is per purpose (service, AI improvement, communications).
   - Minors need a guardian consent path. The minor age comes from the institute's compliance profile; never hard-code a country or an age.
   - No third-party trackers or ad pixels anywhere.
   - Keep the audit log for at least the profile minimum (1 year).
   - Data export and erasure must work.
   - Core: `docs/compliance/privacy-core.md`. India: `docs/compliance/dpdp.md`.
7. **No automatic model retraining or deployment.** Training is offline and manual. A new model ships only after it beats the current one on a frozen held-out set and the owner approves it (ADR-0006).
8. **Money is stored as integer minor units** (paise or cents) with a currency code. GurukulOS never holds or pools institute fees (ADR-0007).
9. **Tests come with the change.** CI (lint, typecheck, test, build) must be green before merge. Don't disable or skip a failing test to get green; fix it or report it in HANDOFF.
10. **Don't push directly to `main`** once branch protection is on. Branch, open a PR, wait for green CI, then squash-merge. Docs-only and context-only changes may go straight to `main` until CI exists (Phase 0).
11. **Stay inside the budget.** The target is under $30 a month total. Don't add a paid service, a new vendor, or a second database or queue (no Redis) without an ADR and an owner entry in OPEN_QUESTIONS.
12. **Simple beats clever.** Write the smallest clean code that meets the acceptance criteria. No speculative abstractions, layers or features. If 100 lines are enough, don't write 1,000. See `docs/implementation/conventions.md` (Simplicity first).

## 3. Where things are

```
AGENTS.md            this file (canonical agent instructions)
CLAUDE.md, GEMINI.md pointers to this file
README.md            human overview
.env.example         every environment variable, empty
context/             persistent memory: STATE, HANDOFF, TASKS, LOG, OPEN_QUESTIONS, GLOSSARY
docs/README.md       map of all docs
docs/product/        vision, features (with acceptance criteria), user flows
docs/architecture/   overview, tech stack, data model, API, AI system, security
docs/compliance/     privacy core (universal) + regional modules (India DPDP)
docs/implementation/ roadmap, conventions, testing, deployment
docs/setup/          owner checklist (accounts and keys), local development
docs/decisions/      ADRs
docs/prompts/        prompts the owner pastes to start or resume an agent (claude-team.md = lead + 4 subagents)
.claude/agents/      Claude Code subagents: db-engineer, api-engineer, web-engineer, qa-reviewer
apps/web             React PWA (created in T-001)
apps/api             Hono API and job worker (created in T-001)
packages/shared      zod schemas and types shared by web and API
packages/db          Drizzle schema, migrations, seed
packages/ai          optional: ONNX model runner (Layer 2), LLM adapter + scrubber + cap (Layer 3)
ml/                  offline Python retraining scripts (Phase 4)
```

## 4. Commands

These become real in T-001; update this section if they change.

```
pnpm install
pnpm dev            # web + api together
pnpm test           # all unit and integration tests
pnpm lint && pnpm typecheck
pnpm build
pnpm db:generate    # create a migration from schema changes
pnpm db:migrate     # apply migrations to DATABASE_URL
pnpm db:seed        # load demo institute and JEE syllabus
```

## 5. How to talk to the owner

- The owner is a solo founder, not always technical in the moment. In HANDOFF and PRs, write plainly: what changed, what they need to do, what's next.
- Anything the owner must do (create an account, paste a key, sign something) goes in `context/OPEN_QUESTIONS.md` with exact steps or a link to `docs/setup/owner-checklist.md`.
- Never claim something works unless you ran it. Say what you ran and what you didn't.
