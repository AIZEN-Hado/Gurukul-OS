# Security

The security boundary is the Convex function. Page and route checks are for UX only (ADR-0012). Read `docs/dev/03-auth.md` for how the template's auth works.

## Authentication

- **Better Auth runs inside Convex** (`src/convex/auth.ts`). Users, sessions and accounts live in the Better Auth component's tables, not in `schema.ts`.
- **Sign-in methods** (feature flags in `src/convex/auth.constants.ts`):
  - phone OTP for Indian mobiles (`+91`), delivered by textbee, WhatsApp or Fast2SMS with fallback, rate limits and a delivery log (`src/convex/otp/`, `docs/dev/06-phone-otp.md`)
  - email + password, with email verification through Resend before the first sign-in (`docs/dev/07-email-verification.md`)
  - Google and other social providers: off until the owner sets them up (Q-2)
- **Sessions:** SvelteKit proxies `/api/auth/*` to Convex, so the session cookie is first-party and `httpOnly`. Better Auth mints a short-lived JWT for the Convex client, and `src/convex/auth.config.ts` makes Convex trust it. Tokens are never put in `localStorage`. There are no third-party scripts on any page.
- **In a function:** `authComponent.getAuthUser(ctx)` (throws when signed out) or `safeGetAuthUser(ctx)` (returns null). **Never accept a `userId`, role or email argument for authorization.**
- **Profile completion:** the date of birth is required before any institute action (F-01). It is stored in `profiles` (T-014).
- **Phone-only users** have a placeholder `...@phone.invalid` email. Never send mail to it; `src/convex/email.ts` already skips these.
- **Tokens GurukulOS issues itself:**
  - invite tokens and guardian-request tokens: random 32 bytes, stored as SHA-256 hashes, single use, expiring
  - public report tokens: the same, with a 14-day expiry
- **App admins** (the GurukulOS operator, not institute admins): the template's admin dashboard and `ADMIN_USER_IDS` env var. The `admin` flag is off until needed. Institute roles are separate and live in `memberships`.

## Authorization: role policy matrix

The access guard enforces the coarse rule. Each function enforces scope (e.g. an educator sees only assigned batches; a parent sees only linked children).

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

Implement it as a single typed policy table in `src/convex/model/access.ts`, with unit tests that enumerate it (T-015).

## Tenant isolation

- Every tenant table has `instituteId` and an index starting with it. Reads go through that index.
- Every public query, mutation and action that touches institute data starts with the access guard, for example `const { membership } = await requireMember(ctx, instituteId, ["owner", "admin"])`. The guard:
  1. derives the user from the session
  2. loads the membership for that institute (active only)
  3. checks the role against the policy table
  4. throws a "not found" `ConvexError` when the user isn't a member, so another institute's existence doesn't leak
- When a function loads a document by id, it checks `doc.instituteId === instituteId` and reports a mismatch as not found.
- Internal functions (`internalQuery`, `internalMutation`) can't be called from the browser. Scheduled jobs use them and still take `instituteId` explicitly.
- Tests seed two institutes with every role. For every public function, a member of A asking for B's data gets "not found" (`convex-test`).

## Secrets

- The repo is public. Real values live only in:
  - **Convex env vars** (`npx convex env set`): `BETTER_AUTH_SECRET`, `RESEND_API_KEY`, OTP channel keys, LLM keys, `ADMIN_USER_IDS`
  - **Vercel env vars:** `CONVEX_DEPLOY_KEY`, `PUBLIC_CONVEX_SITE_URL`, `PUBLIC_APP_ENV`
  - **GitHub Actions secrets** (backups, if T-018 uses them)
  - `.env.local` on a laptop: only the deployment name and public URLs
- Browser-exposed variables are only the `PUBLIC_*` ones in `src/env.ts`. A secret never goes in a `PUBLIC_*` variable.
- Per-institute secrets (e.g. their Razorpay key secret in Phase 5) are encrypted at rest with AES-256-GCM using an `ENCRYPTION_KEY` Convex env var, added when Phase 5 needs it.
- Enable GitHub secret scanning and push protection.

## Files

- Files live in Convex storage. The upload flow:
  1. the browser asks a mutation for an upload URL; the mutation checks role and purpose first
  2. the browser POSTs the file to that URL and gets a `storageId`
  3. a second mutation saves the `storageId`. It reads `contentType` and `size` from the `_storage` system table and checks the allow-list (pdf, png, jpeg, webp) and size (25 MB content, 8 MB doubt images). A file that fails is deleted and the call is refused.
- `ctx.storage.getUrl()` returns an unguessable URL that **does not expire**. Return it only from a query that checked access, and only to people allowed to see the file. For the most sensitive files (consent evidence, photos of minors' work), T-109 decides whether to serve them through an HTTP action that checks the session on every request.
- Strip EXIF metadata from images before saving them (in the browser before upload, or in an action).
- The template's `api.storage.generateUploadUrl` is for avatars and logos; GurukulOS files use their own guarded mutations.

## Transport and headers

- HTTPS only (Vercel and Convex TLS). HSTS.
- Content Security Policy through `kit.csp` in the SvelteKit config (T-016):
  - `default-src 'self'`
  - `connect-src 'self'` plus the Convex cloud and site URLs (including `wss:`)
  - `img-src 'self' blob: data:` plus the Convex site URL for stored files
  - `frame-ancestors 'none'`
- The auth cookie is first-party and same-site. SvelteKit's built-in CSRF check covers form actions; Convex calls use the bearer JWT, not cookies.

## Abuse controls

- Rate limits use `@convex-dev/rate-limiter` (already used for OTP sends and verification emails):
  - sign-in and OTP: the template's limits (`src/convex/otp/rateLimits.ts`, `src/convex/model/emails/rateLimits.ts`)
  - general writes: per user, added per feature where abuse is plausible
  - Layer 3 drafting (if enabled): 20 per hour per educator, plus the monthly cap
  - doubt create: 20 per day per student
- Input size caps on all text args (check string lengths in the mutation). Markdown is rendered with a sanitiser (no raw HTML).
- LaTeX is rendered by KaTeX with `trust: false` and `maxExpand` limits.

## Logging and audit

- Convex function logs (`npx convex logs`, the dashboard). Never `console.log` personal data (names, phones, emails, dates of birth), file ids, prompt text, student answers or secrets.
- `auditLog` covers role changes, consent changes, payments, data requests, exports, erasures, AI approvals and grade overrides.
  - Only `src/convex/model/audit.ts` writes it. No function updates or deletes rows; reviewers check this.
  - It is retained at least 1 year (DPDP Rule 6).
  - Convex functions don't receive the caller's IP address, so it isn't recorded.

## Backups and recovery

- `npx convex export` produces a full snapshot (tables and, optionally, files). T-018 sets up a nightly encrypted export; where it is stored is Q-16. Convex's paid plan also offers scheduled backups in the dashboard.
- Run a restore drill once per phase: import the snapshot into a dev deployment (`npx convex import`), then smoke-test. Never import into production unless the owner asks.

## Breach response (summary; full detail in compliance doc)

1. Contain.
2. Assess scope from the audit log and Convex logs.
3. Notify affected users and the Data Protection Board without delay, with a detailed report to the Board **within 72 hours**.
4. Write a postmortem.

The owner is the incident lead.
