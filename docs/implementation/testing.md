# Testing

## Layers

| Layer | Tool | What | Runs in CI |
| --- | --- | --- | --- |
| Unit | Vitest | Pure logic: marking schemes, grading, fee maths, consent checks, RBAC matrix, scrubber, prompt building, cost calc | yes |
| API integration | Vitest + Hono `app.request` + a real Postgres | Routes with auth, tenancy, validation, DB effects | yes (Postgres service container) |
| Web component | Vitest + Testing Library | Forms, states, critical components (test palette, review diff, Math) | yes |
| End-to-end | Playwright | User flows U-1 to U-8 from `docs/product/user-flows.md` | yes on `main`, optional on PRs (time) |
| Rules and signals | Vitest with fixtures | Priority score, grouping, duplicate matching thresholds, mastery, at-risk rules, spaced repetition, next-class brief | yes |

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
- **Doubt grouping and priority:** fixtures with known groups and expected order.
- **No student-facing AI:** no student-role endpoint returns model output that hasn't been approved, and Layer 2 and 3 endpoints return 404 when disabled.
- **Compliance profiles:** the minor gate uses the profile threshold (`default` and `IN`).
- **Scrubber** (only if Layer 3 is built): a PII table test.
- **Env sync:** every schema key is in `.env.example`.

## Coverage

There's no hard global number. Business-rule modules (`services/`, `packages/ai/src`, grading, fees, consent) should be close to fully covered. Don't write tests that only assert mocks were called.

## Optional AI layers in tests

Layer 2 models run in tests with a tiny fixture ONNX model or a stub runner. Layer 3 uses a `fake` provider returning fixtures, so tests never call a paid API.

## Performance checks (before Phase 2 exit)

- 100 concurrent test-takers autosaving every 10 seconds for 30 minutes against a staging API on the free tier (k6 or autocannon script in `scripts/load/`). Record the results in STATE.
