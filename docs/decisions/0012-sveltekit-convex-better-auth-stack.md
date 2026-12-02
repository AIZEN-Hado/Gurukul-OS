# 0012. Build on the owner's SvelteKit + Convex + Better Auth template

- Status: accepted
- Date: 2026-12-02
- Deciders: owner, claude
- Supersedes: 0001 (monorepo stack), 0002 (API-only database access), 0003 (pg-boss), 0009 (hosting)

## Context
- The owner has a working template, `sveltekit-convex-auth-template`, that their other apps are built on. It has current package versions, India-first phone OTP sign-in, Resend email verification, CI and a Vercel + Convex deploy pipeline.
- The owner decided that GurukulOS uses that stack instead of the stack planned in ADR-0001, 0002, 0003 and 0009. **The product (what GurukulOS does, for whom, and its rules) is unchanged. Only how it is built changes.**
- No application code existed yet (Phase 0 had not started), so nothing has to be migrated.

## Decision
GurukulOS is one SvelteKit app, copied from the template, not a monorepo.

| Concern | Before (superseded) | Now |
| --- | --- | --- |
| Web | React + Vite, React Router, TanStack Query | SvelteKit 3 + Svelte 5 (runes), TypeScript |
| UI | Radix / shadcn-style + Tailwind | Tailwind CSS 4 + Bits UI with the template palette (`src/themes/palette.css`), `src/lib/ui` |
| API | Hono REST under `/v1` | Convex queries, mutations and actions in `src/convex/<feature>/`. No separate API server |
| Validation and shared types | zod in `packages/shared` | Convex validators (`v`) on schema and function args; types from `Doc<"table">` and the generated `api` |
| Database | Supabase Postgres + Drizzle, schema `app`, RLS deny-all | Convex database, `src/convex/schema.ts` |
| Auth | Supabase Auth (email OTP, Google), JWT checked by the API | Better Auth running inside Convex (`@convex-dev/better-auth`): **phone OTP for Indian mobiles** and **email + password with Resend verification**, as the template ships them. Google and other providers are one flag away (`src/convex/auth.constants.ts`) |
| Background jobs | pg-boss | Convex scheduler (`ctx.scheduler.runAfter`) and crons (`src/convex/crons.ts`) |
| Files | Cloudflare R2, presigned URLs | Convex file storage (`generateUploadUrl`, `ctx.storage`) |
| Text search | Postgres full-text + `pg_trgm` | Convex search indexes (full-text, filtered by `instituteId` and similar) |
| Email | Resend | Resend through the `@convex-dev/resend` component |
| Rate limits | in-memory token bucket | `@convex-dev/rate-limiter` component |
| Hosting | Cloudflare Pages + Render (Singapore) + Supabase (Mumbai) | Vercel (region `bom1`, Mumbai) for the site + Convex cloud for the backend |
| Backups | nightly `pg_dump` to R2 | `npx convex export` (details in T-018) |
| Tests | Vitest, Hono test client, Postgres container | Vitest + `convex-test` for backend logic; Playwright against a dev deployment |

What carries over unchanged from the superseded ADRs:
- **One authorization implementation, under test (the intent of 0002).** The browser can only call our public Convex functions; it never reads tables directly. Every function that touches institute data checks access on the server. Route checks in `src/hooks.server.ts` are UX only.
- **No extra queue or cache service (the intent of 0003).** The Convex scheduler and crons do the job queue's work.
- Python stays in `ml/` for offline training only (Phase 4).

## Consequences
- **Much less to build in Phase 0.** Sign-in, sessions, account pages, email verification, phone OTP, rate limiting, CI and the deploy pipeline already exist. Phase 0 tasks are re-planned in `context/TASKS.md` (T-011 onward); T-001 to T-010 are dropped.
- **Realtime for free.** `useQuery` is live, so the doubt inbox, attendance and test palettes update without polling.
- **Sign-in differs from F-01 as first planned.** It is phone OTP and email + password, not email OTP. Phone-only users get a placeholder `...@phone.invalid` email that must never be mailed. Invites and guardian links therefore need a shareable link (WhatsApp, SMS), not only email. `docs/product/features.md` F-01 is updated.
- **Things that need a design decision at their task, because the old plan relied on Postgres or R2:**
  - **Text similarity.** Convex search is full-text with relevance ranking, with no trigram similarity score. Doubt grouping by target is unaffected. "Looks like this existing doubt" and answer-bank matching (F-30, F-35) use search indexes filtered by topic; the threshold idea becomes "top N results". Question duplicate detection (F-20) uses a normalised stem hash.
  - **File URLs.** `ctx.storage.getUrl()` returns an unguessable URL that does not expire, unlike a 5-minute presigned link. Return such URLs only from functions that checked access. For the most sensitive files (consent evidence, photos of minors' work), decide at T-109 whether to serve them through an HTTP action that checks the session each time.
  - **Upload limits.** A Convex upload URL does not enforce type or size. The mutation that saves a `storageId` must check `contentType` and `size` from the `_storage` system table and delete files that break the rules.
  - **Audit log.** Convex has no database grants, so "insert-only" is enforced in code: one `model/audit.ts` helper inserts rows, and no function updates or deletes them (checked in review).
  - **Layer 2 models (ONNX on CPU).** Whether `onnxruntime-node` runs inside a Convex Node action or needs a small separate service is decided at T-310, with an ADR.
  - **i18n.** The template has none. Plan: a plain typed dictionary in `src/lib/i18n/` (English, Hindi falling back to English). Adding an i18n library needs an ADR.
- **Data location changes.** The old plan put the database in Mumbai. Convex hosts data in the regions it offers, which may not include India. Q-15 asks the owner to confirm this is acceptable for the pilot institute and the DPDP module before real student data goes in. The site itself is served from Mumbai.
- **Costs change.** Convex and Vercel both have free tiers for development. Vercel's free (Hobby) plan is for non-commercial use, so a paid pilot may need Vercel Pro, and a growing institute may need Convex's paid plan. Check current prices before relying on them; Q-14 asks the owner to confirm the budget. Rule 11 (under $30 a month) is still the target.
- **Lock-in.** Convex is a managed platform. Moving off it later means rewriting the data layer. Accepted, because it removes a separate API server, queue, file store and auth service.

## Alternatives considered
- **Keep the planned React + Hono + Supabase stack.** Rejected by the owner: their template is proven in their other apps and already has the auth and deploy work done.
- **Use Better Auth organizations as institutes.** Not decided here; see T-015. The template creates a "Personal Organization" for every new user (students and minors included), organization invitations are email-only, and GurukulOS needs six roles with batch scoping and guardian links. The recommended path is GurukulOS's own `institutes` and `memberships` tables, with the template's `organizations` flag left off.
