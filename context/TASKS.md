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
| T-105 | Notices and consent: compliance profiles in `packages/shared/compliance/` (default + IN, ADR-0011), versioned notices, per-purpose consent, guardian consent flow, withdraw (F-06) | T-104 | ready |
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

## Phase 3: Teacher tools, rules first (F-30 to F-39)

Design: `docs/architecture/ai-system.md`, ADR-0010. No student-facing AI. Layer 1 (rules, SQL, Postgres text search) is the default.

| ID | Task | Depends | Status |
| --- | --- | --- | --- |
| T-301 | Doubt posting against a target, "what I tried", "Me too", photo with EXIF strip (F-30) | T-201, T-109 | ready |
| T-302 | Doubt inbox: grouping, priority score, group actions, "Got it" / "Still confused" loop (F-31) | T-301 | ready |
| T-303 | Enable `pg_trgm` + full-text search; duplicate-doubt suggestion (F-30, F-35) | T-301 | ready |
| T-304 | Answer bank: store replies by target, suggest on new doubts with match reasons (F-35) | T-302, T-303 | ready |
| T-305 | Homework: assignment, due dates, hint ladders, submissions (F-33) | T-201 | ready |
| T-306 | Homework checking: auto-grade objective answers, column-view queue, labels saved (F-34) | T-305 | ready |
| T-307 | Student signals: topic mastery, question difficulty, at-risk rules with reasons, spaced-repetition revision list (F-36) | T-204, T-306 | ready |
| T-308 | Next-class brief (F-32) | T-302, T-307 | ready |
| T-309 | Template-based parent reports and expiring share links (F-37) | T-108, T-204, T-306 | ready |
| T-310 | Optional Layer 2: port classlyai grader and reranker as ONNX on CPU, behind a setting (F-38) | T-306 | ready (copy artifacts from `AIZEN-Hado/classlyai` `ml/`; check that repo's AGENTS.md before touching models) |
| T-311 | Optional Layer 3: provider adapter, scrubber, cap, educator-only drafting, off by default (F-39) | T-201 | ready (live calls need Q-5) |

## Phase 4: Measure, then decide (expand later)

| ID | Task | Status |
| --- | --- | --- |
| T-401 | Metrics: doubt resolution time, "Still confused" rate, answer-bank reuse rate, suggestion accept rate, signal precision (did flagged students actually struggle?) | ready |
| T-402 | Tune rule thresholds and weights from real data; record changes in an ADR | ready |
| T-403 | De-identified label export (educator grading decisions with `ai_improvement` consent) to private R2 | ready |
| T-404 | Retrain the classlyai grader on real labels (Runpod; check balance first); frozen held-out set | ready (needs at least several hundred labels) |
| T-405 | Model registry, shadow mode, manual promotion (ADR-0006) | ready |
| T-406 | OCR for handwritten homework photos (open-source, CPU), only if checking load proves it's needed | ready |
| T-407 | Outcomes reporting (aggregated, publishable) | ready |

## Phase 5: Scale and launch, to be expanded later

| ID | Task | Status |
| --- | --- | --- |
| T-501 | Self-serve institute signup; GurukulOS subscription billing (after pricing is decided: Q-9) | blocked: Q-9 |
| T-502 | Online fee collection through each institute's own Razorpay account and webhooks | blocked: Q-7 |
| T-503 | Complete Hindi translation | ready |
| T-504 | Offline-friendly PWA (cached content, queued attendance) | ready |
| T-505 | Security review, load test, India DPDP readiness review (before 2027-05-13) | ready |
| T-507 | Regional modules for each new country before onboarding there (doc + profile + tests + lawyer review) | ready when needed |
| T-506 | Public pages: privacy policy, terms, AI disclosure, compliance statement (needs lawyer: Q-8) | blocked: Q-8 |
