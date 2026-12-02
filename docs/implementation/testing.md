# Testing

How the template's two test tools work, and how to run Playwright against a dev deployment: `docs/dev/09-testing.md`. This file says what GurukulOS must test.

## Layers

| Layer | Tool | What | Runs in CI |
| --- | --- | --- | --- |
| Business rules | Vitest, `*.test.ts` next to the code in `src/convex/model/` | Pure logic: marking schemes, grading, fee maths, consent checks, the role policy table, priority score, grouping, mastery, at-risk rules, spaced repetition, the scrubber | yes |
| Backend functions | Vitest + `convex-test` (`edge-runtime`) | Queries and mutations with auth, tenancy, validation and database effects, against an in-memory Convex | yes |
| Pages | Playwright, `tests/e2e/` | User flows U-1 to U-8 from `docs/product/user-flows.md`, on a phone-sized browser, against the **dev** deployment | no (needs a deployment and test phones; run locally) |

`pnpm test` runs Vitest. `pnpm test:e2e` runs Playwright.

**Only real tests.** Each test must be able to fail when the behaviour it guards breaks. No tests that restate a table, a string or static data, no tests that only check a mock was called, and nothing tested twice across Vitest and Playwright.

## Backend tests with convex-test

- `convexTest(schema, modules)` gives each test a fresh in-memory database. Seed helpers create two institutes (A and B) with a member of every role.
- Act as a user with `t.withIdentity(...)`. GurukulOS's access guard reads the Better Auth user, so the seed helper must create users the way the guard expects. T-015 settles this and documents the helper here.
- Scheduled functions: `vi.useFakeTimers()` and `t.finishAllScheduledFunctions(vi.runAllTimers)`.

## Required tests

- **Every public function that touches institute data:**
  - the allowed role succeeds
  - a signed-out caller is refused
  - a member with a role that isn't allowed is refused
  - **cross-tenant: a member of A asking for B's data gets "not found"**
- **Every marking rule:** a table-driven unit test, including JEE Advanced partial marking for multi-correct.
- **Consent gate:** a minor without parent `service` consent can't read batch content, tests or doubts.
- **Anonymisation:** after it runs, no personal field remains for that user and their files are deleted from storage.
- **Doubt grouping and priority:** fixtures with known groups and expected order.
- **No student-facing AI:** no student-role function returns model output that hasn't been approved, and Layer 2 and 3 functions refuse when disabled.
- **Compliance profiles:** the minor gate uses the profile threshold (`default` and `IN`).
- **Scrubber** (only if Layer 3 is built): a PII table test.
- **Upload checks:** a file with the wrong type or size is deleted and refused.

The template's own tests (`src/convex/otp/*.test.ts`) stay and must keep passing.

## Optional AI layers in tests

Layer 2 models run in tests with a tiny fixture model or a stub runner. Layer 3 uses a `fake` provider returning fixtures, so tests never call a paid API.

## Performance checks (before Phase 2 exit)

- 100 simulated test-takers autosaving every 10 seconds for 30 minutes against the staging deployment. Check the Convex dashboard for function time and errors and the free-plan limits. Record the results in STATE.
