# Testing

## Layers

| Layer | Tool | What | Runs in CI |
| --- | --- | --- | --- |
| Unit | Vitest | Pure logic: marking schemes, grading, fee maths, consent checks, RBAC matrix, scrubber, prompt building, cost calc | yes |
| API integration | Vitest + Hono `app.request` + a real Postgres | Routes with auth, tenancy, validation, DB effects | yes (Postgres service container) |
| Web component | Vitest + Testing Library | Forms, states, critical components (test palette, review diff, Math) | yes |
| End-to-end | Playwright | User flows U-1 to U-8 from `docs/product/user-flows.md` | yes on `main`, optional on PRs (time) |
| AI evals | `pnpm eval` | Task quality on golden sets. CI uses the fake provider with recorded fixtures; live runs are manual | fixtures only |

## Database in tests

- CI runs a `postgres` service container (the same major version as Supabase) and applies migrations before tests.
- Each test file gets a fresh schema or transaction rollback. Seed helpers create two institutes (A and B) with every role.
- Auth in tests: sign JWTs with a test JWKS key pair. The verifier reads the JWKS URL from env, which points at a local test JWKS in CI.
- Locally, use `supabase start` (Supabase CLI) or the same Docker Postgres.

## Required tests

- **Every endpoint:**
  - happy path
  - validation error
  - unauthorised (no token: 401)
  - forbidden role (403)
  - **cross-tenant (404)**
- **Every marking rule:** a table-driven unit test, including JEE Advanced partial marking for multi-correct.
- **Consent gate:** a minor without parent `service` consent can't read batch content, tests or doubts.
- **Anonymisation job:** after it runs, no personal field remains for that user and their files are gone (mock R2).
- **AI publish path:** there is no endpoint through which a `pending_review` draft is visible to a student. Assert that it's absent from student endpoints.
- **Scrubber:** a PII table test. Each new AI task adds its own cases.
- **Budget guard:** blocks at 100%, warns at 80%.
- **Env sync:** every schema key is in `.env.example`.

## Coverage

There's no hard global number. Business-rule modules (`services/`, `packages/ai/src`, grading, fees, consent) should be close to fully covered. Don't write tests that only assert mocks were called.

## Fake AI provider

`packages/ai/src/providers/fake.ts` returns fixture responses keyed by task and input hash. Used in all automated tests and when `AI_PROVIDER=fake` locally, so the whole product works without an API key.

## Performance checks (before Phase 2 exit)

- 100 concurrent test-takers autosaving every 10 seconds for 30 minutes against a staging API on the free tier (k6 or autocannon script in `scripts/load/`). Record the results in STATE.
