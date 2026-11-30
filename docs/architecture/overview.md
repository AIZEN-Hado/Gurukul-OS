# Architecture overview

## System diagram

```mermaid
flowchart LR
  subgraph Client["Browser / phone (PWA)"]
    WEB[apps/web<br/>React + Vite]
  end

  subgraph CF["Cloudflare"]
    PAGES[Pages<br/>static hosting]
    R2[(R2<br/>private files + backups)]
  end

  subgraph Render["Render (Singapore)"]
    API[apps/api<br/>Hono on Node 24]
    WORKER[Job worker<br/>pg-boss, same process in v1]
  end

  subgraph Supabase["Supabase (Mumbai)"]
    AUTH[Auth<br/>email OTP, Google]
    PG[(Postgres<br/>schema app + pgboss)]
  end

  ANTH[Anthropic API<br/>Claude Haiku / Sonnet]
  RESEND[Resend<br/>email]

  WEB -- static assets --> PAGES
  WEB -- sign in --> AUTH
  WEB -- "REST /v1 + JWT" --> API
  WEB -- presigned PUT/GET --> R2
  API -- verify JWT via JWKS --> AUTH
  API -- SQL (Drizzle) --> PG
  API -- enqueue --> PG
  WORKER -- poll jobs --> PG
  WORKER -- drafts --> ANTH
  API -- presign --> R2
  WORKER -- send --> RESEND
  GHA[GitHub Actions<br/>CI, migrations, nightly backup] -- pg_dump, encrypted --> R2
```

## Request lifecycle

1. The web app signs the user in with Supabase Auth and gets a JWT.
2. Every API call sends `Authorization: Bearer <jwt>`. The API verifies it against the Supabase JWKS (cached), loads the user, and for `/v1/institutes/:instituteId/...` loads the membership and checks the role policy.
3. Handlers validate input with zod schemas from `packages/shared`, call repository functions in `packages/db` (which always take `instituteId`), and return JSON. Errors are `application/problem+json`.
4. Slow or external work goes to the job queue (pg-boss tables in the same Postgres):
   - AI drafts
   - emails
   - analytics rollups
   - dataset snapshots
5. The worker processes jobs with retries and writes results (for example, `ai_drafts` rows). The web app polls or refetches.

## Why these boundaries

- **The browser never talks to the database directly.** The Supabase Data API is not used for app tables:
  - tables live in schema `app`, which is not exposed
  - RLS is enabled with no policies
  - the API is the only path
  
  Authorization logic therefore lives in one place, in TypeScript, under test (ADR-0002).
- **The browser never calls an AI provider.** Keys, scrubbing, budgets and logging are enforced server-side.
- **One database, one queue.** pg-boss uses Postgres, so there's no Redis to pay for or operate (ADR-0003).
- **The worker runs in the API process in v1** (a separate `pnpm worker` entry point exists, so it can be split into its own Render service later without code changes).

## Repository layout

```
apps/
  web/                 React PWA
    src/routes/        route modules (React Router)
    src/features/      feature folders: batches/, attendance/, tests/, review/ …
    src/components/    shared UI (incl. Math.tsx for KaTeX)
    src/lib/           api client, auth, i18n, query client
    src/locales/       en.json, hi.json
  api/
    src/index.ts       server entry
    src/worker.ts      job worker entry
    src/app.ts         Hono app factory (used by tests via app.request)
    src/middleware/    auth, tenancy, rbac, errors, logging, rate-limit
    src/routes/        one file per resource, mounted under /v1
    src/jobs/          job handlers: ai.*, email.*, analytics.*, dataset.*
    src/services/      business logic (pure where possible)
packages/
  shared/              zod schemas (request/response), enums, env schemas, types
  db/
    src/schema/        Drizzle table definitions (schema "app")
    src/repos/         repository functions, all take instituteId
    migrations/        generated SQL (committed)
    seed/              demo institute, JEE syllabus
  ai/
    src/providers/     anthropic.ts, openai.ts, fake.ts (tests)
    src/tasks/         one module per task: questionGenerate, solverCheck, doubtReply …
    prompts/<task>/vN.md   versioned prompt templates
    src/scrub.ts       PII scrubber
    src/budget.ts      budget guard
    evals/             golden sets and fixtures
ml/                    Python, offline training (Phase 4); not deployed
```

## Module dependency rules

- `apps/*` may import `packages/*`. Packages never import apps.
- `packages/shared` imports nothing internal.
- `packages/db` imports `shared`. `packages/ai` imports `shared` (not `db`; the API passes data in and persists results).
- Business rules (grading, marking schemes, fee maths, consent checks) are pure functions in `apps/api/src/services` or `packages/shared`, unit-tested without a database.
