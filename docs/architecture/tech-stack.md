# Tech stack

Use the **current stable version** of each item when scaffolding (T-001), then record exact versions in `context/STATE.md`. Upgrading a major version needs an ADR only if it changes how code is written.

| Layer | Choice | Why | Alternatives rejected |
| --- | --- | --- | --- |
| Language | TypeScript (strict) everywhere except `ml/` | One language for web, API and shared types; agents write it well | Separate Python backend: two stacks for a solo founder |
| Monorepo | pnpm workspaces | Fast, simple, no extra build orchestrator needed | Turborepo or Nx: add later only if builds get slow |
| Runtime | Node.js 24 LTS | LTS; the owner already uses Node 24 | Bun or Deno: less hosting support |
| Web | React + Vite, React Router, TanStack Query, Tailwind CSS | Known stack from classlyai; fast dev; huge ecosystem | Next.js: SSR not needed for an authenticated app; costs hosting complexity |
| UI components | Headless primitives (Radix) styled with Tailwind; shadcn-style copied components | Accessible, no runtime cost | Heavy UI kits |
| Math | KaTeX | Fast LaTeX rendering for JEE content | MathJax: slower |
| PWA | Vite PWA plugin (service worker, manifest) | Installable on Android; offline cache later | Native apps: out of scope |
| i18n | i18next + react-i18next | Standard; English and Hindi first | none |
| API | Hono on `@hono/node-server`, `@hono/zod-openapi` | Small, fast, typed, built-in test client (`app.request`), OpenAPI from zod | Express: untyped; the owner knows it, but Hono is close enough |
| Validation | zod (shared between web and API) | One schema → types, validation and OpenAPI | none |
| Database | Supabase Postgres (Mumbai region) | Managed Postgres + Auth in one free project; owner already started on Supabase | Neon + separate auth |
| ORM / migrations | Drizzle ORM + drizzle-kit | SQL-like, typed, plain SQL migrations committed to the repo | Prisma: heavier runtime, less SQL control |
| Auth | Supabase Auth (email OTP, Google OAuth); API verifies JWT with JWKS (`jose`) | Free up to a large MAU count; no password storage | Phone OTP: SMS costs money (add later) |
| Jobs | pg-boss (Postgres-backed queue) | No Redis; retries, scheduling, cron | BullMQ + Redis: extra service and cost |
| Files | Cloudflare R2 via S3 API (`@aws-sdk/client-s3`, presigner) | 10 GB free, zero egress fees | Supabase Storage: 1 GB free, egress costs |
| Smart features | **Layer 1:** SQL, Postgres `pg_trgm` + full-text search, simple algorithms (priority scores, spaced repetition) | $0, explainable, no training needed (ADR-0010) | Training a model for everything |
| Own models (optional) | **Layer 2:** classlyai grader and reranker as ONNX via `onnxruntime-node` on CPU | Already trained; no API cost | GPU inference: cost |
| LLM (optional, off) | **Layer 3:** Anthropic (`claude-haiku-5-5`) or OpenAI via adapter, educator-only drafting | Allowed for products used by minors with safeguards | **Gemini: banned** (ADR-0004) |
| Email | Resend | Simple API, free starter tier | SES: more setup |
| Logging | pino (JSON) with redaction | Fast, structured | none |
| Errors | Sentry (free tier), optional | Free error tracking; PII scrubbing on | none |
| Testing | Vitest, Testing Library, Playwright, Testcontainers or local Supabase for DB tests | See `docs/implementation/testing.md` | Jest |
| CI | GitHub Actions | Free for public repos | none |
| Hosting (web) | Cloudflare Pages | Free, global CDN | Render static |
| Hosting (API) | Render web service, Singapore region | Owner already uses Render; free tier sleeps, Starter (about $7/month) when pilot goes live | Fly.io, Railway |
| ML training (Phase 4) | Python, PyTorch, sentence-transformers; Runpod GPU on demand; ONNX export | Small task models; owner has Runpod | Always-on GPU: too costly |

## AI cost

- Layers 1 and 2 cost nothing per use.
- Layer 3 is off by default. If an institute enables it, Claude Haiku 5.5 costs about $0.0003 per draft (prices change; check before relying on this), capped per institute.

## Monthly budget (pre-revenue)

| Item | Cost |
| --- | --- |
| Supabase Free (2 projects) | $0 (pauses after a week idle, no backups; we run our own nightly backup) |
| Render Free → Starter when live | $0 → about $7 |
| Cloudflare Pages + R2 (≤ 10 GB) | $0 |
| Resend starter tier | $0 |
| Domain | About $1 |
| LLM API (optional, off by default) | $0 |
| GitHub Actions (public repo) | $0 |
| **Total** | **About $1 to $8** |

When paying institutes arrive, upgrade to Supabase Pro ($25: backups, no pausing). That's about $40 a month total, which should be covered by the first paying institute.
