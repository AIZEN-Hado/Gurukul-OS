# Security

## Authentication

- Supabase Auth issues JWTs. The web app uses `@supabase/supabase-js`, with the session in its default storage; there are no third-party scripts on any page.
- The API verifies tokens with `jose` against `${SUPABASE_URL}/auth/v1/.well-known/jwks.json` (cached, refreshed on unknown `kid`). It checks `iss`, `aud`, `exp`.
  - If the project still uses a legacy shared JWT secret, support HS256 verification with `SUPABASE_JWT_SECRET` as a fallback, and record which mode is used in STATE.
- On first verified request, upsert `app.users`. The DOB is required before any institute action.
- Sessions are revoked by Supabase. The API never issues its own long-lived tokens, except:
  - invite tokens and guardian-request tokens: random 32 bytes, stored as SHA-256 hashes, single use, expiring
  - public report tokens: same, with a 14-day expiry

## Authorization: role policy matrix

The middleware enforces the coarse rule. Handlers enforce scope (e.g. an educator sees only assigned batches; a parent sees only linked children).

| Capability | Owner | Admin | Educator | Assistant | Student | Parent |
| --- | --- | --- | --- | --- | --- | --- |
| Institute settings, billing, delete institute | ✓ | | | | | |
| Members and invites | ✓ | ✓ (not owners) | | | | |
| Audit log, data requests | ✓ | | | | | |
| Batches create, archive | ✓ | ✓ | | | | |
| Batch edit, schedule, content | ✓ | ✓ | assigned | | | |
| Attendance mark | ✓ | ✓ | assigned | assigned | | |
| Fees plans | ✓ | ✓ | | | | |
| Record payments | ✓ | ✓ | | ✓ | | |
| View dues | ✓ | ✓ | | ✓ | own | own child |
| Questions, tests | ✓ | ✓ | ✓ | | | |
| Take tests, post doubts | | | | | enrolled | |
| Doubt inbox, homework checking, briefs | ✓ | ✓ | assigned | assigned (no publish unless setting) | | |
| Post doubts, submit homework | | | | | enrolled | |
| Optional AI drafting (Layer 3) | ✓ | ✓ | ✓ | | | |
| Consents | view | view | | | own (adult) | own child |

Implement it as a single typed policy table in `apps/api/src/middleware/rbac.ts`, with unit tests that enumerate it.

## Tenant isolation

- Every repository function signature starts with `instituteId`. There is no "get by id" without tenant scope.
- A lint rule or code review checklist: any raw SQL must include `institute_id = $1`.
- Integration tests seed two institutes. For every route, a member of A requesting B's resource gets 404.
- Postgres RLS is enabled with no policies on all `app` tables, and the `app` schema is not exposed through the Supabase Data API.
  - If the Data API is ever enabled for these tables, write policies first (ADR required).

## Secrets

- The repo is public. Real values live only in:
  - local `.env` (git-ignored)
  - Render environment
  - Cloudflare Pages environment (public `VITE_*` values only)
  - GitHub Actions secrets
- Browser-exposed variables are only `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_API_URL`. The secret / service-role key never goes to the web.
- Per-institute secrets (e.g. their Razorpay key secret in Phase 5) are encrypted at rest with AES-256-GCM using `ENCRYPTION_KEY`.
- Enable GitHub secret scanning and push protection. Add `gitleaks` to CI (T-002).

## Files

- Private R2 buckets only. Uploads go through `POST .../uploads`:
  - the server checks role, purpose, MIME allow-list (pdf, png, jpeg, webp) and size (25 MB content, 8 MB doubt images)
  - it returns a presigned PUT valid for 5 minutes, with the content type fixed
  - object keys are `inst/<instituteId>/<purpose>/<uuid>` (never user-chosen names)
- Downloads use presigned GET URLs valid for 5 minutes, issued after an authorization check.
- Strip EXIF metadata from images server-side or in a job before AI use.

## Transport and headers

- HTTPS only (platform TLS). HSTS.
- CSP:
  - `default-src 'self'`
  - `connect-src` the API, Supabase and the R2 endpoint
  - `img-src 'self' blob: data:` plus the R2 domain
  - `frame-ancestors 'none'`
- CORS: only `APP_URL` origins.
- Cookies are not used for auth, which removes CSRF on the API. If cookies are added, add CSRF protection.

## Abuse controls

- Rate limits (in-memory token bucket per instance in v1; move to Postgres if more than one instance):
  - auth-adjacent endpoints: 10 per minute per IP
  - general: 120 per minute per user
  - Layer 3 drafting (if enabled): 20 per hour per educator, plus the monthly cap
  - doubt create: 20 per day per student
- Input size caps on all text fields. Markdown is rendered with a sanitiser (no raw HTML).
- LaTeX is rendered by KaTeX with `trust: false` and `maxExpand` limits.

## Logging and audit

- pino JSON logs. Redact `authorization`, `cookie`, `email`, `phone`, `full_name`, `date_of_birth`, file keys and any `*_secret`. Never log prompt text or student answers.
- `audit_log` covers role changes, consent changes, payments, data requests, exports, erasures, AI approvals and grade overrides.
  - It is insert-only and retained at least 1 year (DPDP Rule 6).
  - The DB role used by the API has no `UPDATE` or `DELETE` on `audit_log`.
- Sentry (optional): `sendDefaultPii: false`, scrub request bodies.

## Backups and recovery

- A nightly `pg_dump` (GitHub Action), encrypted with `age` to the owner's public key, goes to R2 `gurukul-backups` with 30-day retention. The private key stays offline with the owner.
- Run a restore drill once per phase (documented in `docs/implementation/deployment.md`).
- On Supabase Pro, daily platform backups are available as well.

## Breach response (summary; full detail in compliance doc)

1. Contain.
2. Assess scope from the audit and access logs.
3. Notify affected users and the Data Protection Board without delay, with a detailed report to the Board **within 72 hours**.
4. Write a postmortem.

The owner is the incident lead.
