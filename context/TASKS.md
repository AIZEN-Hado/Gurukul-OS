# TASKS: backlog

Status values: `ready`, `in_progress (agent, date)`, `blocked: Q-n`, `review` (PR open), `done (date)`, `dropped (reason)`.
Rules: take the first `ready` task whose dependencies are `done`. Never reuse an ID. Add new tasks at the end of the right phase with the next free number. Feature IDs (F-xx) refer to `docs/product/features.md`. The phase plan is in `docs/implementation/roadmap.md`.

Phases 0 to 3 are detailed. Expand later phases into smaller tasks when you reach them.

---

## Phase 0: Foundations

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-001 | Scaffold the monorepo | none | ready |
| T-002 | CI on GitHub Actions | T-001 | ready |
| T-003 | Typed env loading | T-001 | ready |
| T-004 | DB package and base schema | T-001, T-003 | ready |
| T-005 | API skeleton | T-001, T-003 | ready |
| T-006 | Authentication | T-004, T-005 | ready (needs a Supabase project to run end to end; can use local Supabase CLI) |
| T-007 | Tenancy and roles | T-006 | ready |
| T-008 | Web shell | T-001 | ready |
| T-009 | Deploy pipeline | T-002, T-006, T-008 | blocked: Q-1, Q-3, Q-4 |
| T-010 | Nightly encrypted backups | T-009 | blocked: Q-4 |

**T-001 Scaffold the monorepo.**
- pnpm workspaces: `apps/web`, `apps/api`, `packages/shared`, `packages/db`, `packages/ai`.
- TypeScript strict everywhere, ESLint (flat config) + Prettier, Vitest.
- Root scripts: `dev`, `build`, `test`, `lint`, `typecheck`, `format`. Add `.nvmrc` (Node 24) and `packageManager` in root `package.json`.
- Docs: `docs/architecture/overview.md`, `docs/architecture/tech-stack.md`, `docs/implementation/conventions.md`.
- AC:
  - On a clean clone, `pnpm install && pnpm lint && pnpm typecheck && pnpm test && pnpm build` passes.
  - Versions are recorded in `context/STATE.md`.
  - AGENTS.md section 4 is accurate.

**T-002 CI.** Workflow runs on every PR and push to `main`: install (with cache), lint, typecheck, test, build. Add `.github/pull_request_template.md` if missing.
- AC:
  - A PR shows a green check.
  - A deliberately failing test turns it red (then revert).

**T-003 Env loading.**
- `packages/shared/env` exports zod schemas for server and web env. The API fails fast with a clear message listing missing variables.
- A test asserts that every key in the schemas appears in `.env.example`, and the reverse.
- Docs: `docs/setup/owner-checklist.md`.

**T-004 DB package.**
- Drizzle config, schema in Postgres schema `app` (not `public`).
- Tables: `institutes`, `users`, `memberships`, `audit_log`. Enable RLS on every table with no policies (deny by default).
- Scripts: `db:generate`, `db:migrate`, `db:seed`. The seed creates a demo institute.
- Docs: `docs/architecture/data-model.md`.
- AC: migrations apply to a fresh database, and the seed is idempotent.

**T-005 API skeleton.**
- Hono on `@hono/node-server`, `GET /health` with a DB ping.
- Request ID, pino logging with PII redaction, problem+json errors (RFC 9457), CORS limited to `APP_URL`, security headers.
- zod-openapi route definitions with the spec served at `/openapi.json` (not in prod UI).
- Docs: `docs/architecture/api.md`, `docs/architecture/security.md`.

**T-006 Authentication.**
- Web: Supabase Auth with email OTP and Google.
- API: verify Supabase JWT via the project JWKS, upsert `users` on first call, `GET /v1/me`.
- DOB is collected at profile completion (needed for minor detection).
- Docs: `docs/architecture/security.md`, F-01.
- AC: integration tests cover bad, expired and wrong-issuer tokens.

**T-007 Tenancy and roles.**
- Middleware resolves `:instituteId` and the membership, and enforces the role policy matrix from `docs/architecture/security.md`.
- Repository helpers require `instituteId`.
- AC: cross-tenant tests for every route exist and pass. Requesting another institute's resource returns 404.

**T-008 Web shell.**
- React Router, TanStack Query, typed API client from `packages/shared`, Tailwind.
- Layout for desktop and phone; auth guard; institute switcher.
- i18n scaffolding (en, hi), a KaTeX math component, PWA manifest and icons (placeholder).
- No third-party analytics.
- AC: Lighthouse PWA installable; works at 360px width.

**T-009 Deploy.**
- API to Render (Singapore), web to Cloudflare Pages.
- Migrations run as a manual GitHub Action (`workflow_dispatch`) against prod.
- Docs: `docs/implementation/deployment.md`.

**T-010 Backups.** A nightly GitHub Action runs `pg_dump` on prod, encrypts with `age` (public key in secrets), uploads to the private R2 bucket, and keeps 30 days. Include a documented restore drill.

## Phase 1: Run an institute (F-02 to F-12)

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-101 | Institute onboarding and settings (F-02) | T-007 | ready |
| T-102 | Member invites (educator, admin, assistant) by email link (F-03) | T-101 | ready |
| T-103 | Batches CRUD and educator assignment (F-04) | T-101 | ready |
| T-104 | Student enrolment: batch invite code or link, CSV import, minor detection (F-05) | T-103 | ready |
| T-105 | Notices and consent: versioned notices, per-purpose consent, parent consent flow, withdraw (F-06) | T-104 | ready |
| T-106 | Syllabus topic tree, seeded with JEE Main and Advanced; institute can extend (F-07) | T-004 | ready |
| T-107 | Timetable and sessions (F-08) | T-103 | ready |
| T-108 | Attendance, mobile-first; student and parent view (F-09) | T-107 | ready |
| T-109 | Content library: R2 presigned upload, PDFs, links, unlisted video links (F-10) | T-103 | blocked: Q-4 for real R2 (build against a local S3 mock first) |
| T-110 | Announcements, email via Resend, "share on WhatsApp" link (F-11) | T-103 | ready (Resend key needed to send for real: Q-6) |
| T-111 | Fees: plans, invoices, manual and UPI payment recording, receipts, dues list (F-12) | T-104 | ready |
| T-112 | Data rights: export my data, erasure workflow, grievance form, audit log viewer (F-13) | T-105 | ready |

Acceptance criteria for each live in `docs/product/features.md` under the F-number.

## Phase 2: Assessments (F-20 to F-25)

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-201 | Question bank with Markdown + LaTeX editor, image upload, tagging, 5 question types (F-20) | T-106 | ready |
| T-202 | Test builder: sections, marking presets (JEE Main, JEE Advanced, custom), windows (F-21) | T-201 | ready |
| T-203 | Test-taking UI: timer, palette, mark for review, autosave, resume (F-22) | T-202 | ready |
| T-204 | Auto-grading and results: rank, topic accuracy, time per question (F-23) | T-203 | ready |
| T-205 | Educator analytics per batch (F-24) | T-204 | ready |
| T-206 | Question import from CSV or Markdown (F-25) | T-201 | ready |

## Phase 3: AI inside structure (F-30 to F-39)

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-301 | `packages/ai` core: adapters (Anthropic, OpenAI), task registry, versioned prompts, zod structured output, child-safety system prompt, PII scrubber, budget guard, `ai_drafts` logging (F-30) | T-004 | ready (live calls need Q-5) |
| T-302 | Review queue UI: approve, edit, reject with reason tags, diff view, bulk approve (F-31) | T-301 | ready |
| T-303 | AI question generation with independent solver check (F-32) | T-301, T-201 | ready |
| T-304 | AI solution drafts (F-33) | T-303 | ready |
| T-305 | Doubt desk: student posts text or photo, AI draft, educator review, reply with AI disclosure (F-34) | T-302 | ready |
| T-306 | Short-answer grading assist: add-credit suggestions only (F-35) | T-204, T-302 | ready |
| T-307 | Post-test feedback drafts (F-36) | T-204, T-302 | ready |
| T-308 | Weekly parent report drafts (F-37) | T-108, T-204, T-302 | ready |
| T-309 | Few-shot memory: approved and edited examples per institute and topic go into prompts (F-38) | T-302 | ready |
| T-310 | AI usage dashboard and per-institute budgets (F-39) | T-301 | ready |
| T-311 | Eval harness: golden sets, recorded fixtures in CI, live eval command | T-301 | ready |

Design: `docs/architecture/ai-system.md`.

## Phase 4: Learning loop (moat), to be expanded later

| ID | Task | Status |
| --- | --- | --- |
| T-401 | Correction capture: diff, edit distance, reason tags (finish what T-302 started) | ready |
| T-402 | Training-eligibility rules and de-identification pipeline | ready |
| T-403 | Dataset snapshot job to private R2 with manifest | ready |
| T-404 | `ml/` Python training scripts for small task models (grader, question-quality classifier); frozen held-out sets | ready |
| T-405 | Model registry, shadow mode, manual promotion | ready |
| T-406 | Outcomes reporting (aggregated, publishable) | ready |

## Phase 5: Scale and launch, to be expanded later

| ID | Task | Status |
| --- | --- | --- |
| T-501 | Self-serve institute signup; GurukulOS subscription billing (after pricing is decided: Q-9) | blocked: Q-9 |
| T-502 | Online fee collection through each institute's own Razorpay account and webhooks | blocked: Q-7 |
| T-503 | Complete Hindi translation | ready |
| T-504 | Offline-friendly PWA (cached content, queued attendance) | ready |
| T-505 | Security review, load test, DPDP readiness review (before 2027-05-13) | ready |
| T-506 | Public pages: privacy policy, terms, AI disclosure, compliance statement (needs lawyer: Q-8) | blocked: Q-8 |
