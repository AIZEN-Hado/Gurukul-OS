# Backend functions

> This file was the REST API plan (Hono, `/v1/...`). ADR-0012 replaced the API server with Convex functions. The filename stays so links keep working.

The browser talks to the backend only through public Convex functions (`query`, `mutation`, `action`) in `src/convex/<feature>/`. They are called as `api.<feature>.<file>.<name>` from Svelte with `useQuery` / `useMutation` (`convex-svelte`), or from SSR loads with `createConvexHttpClient` (see `src/routes/+layout.server.ts`).

## Conventions

- **Files per feature:** `src/convex/<feature>/queries.ts`, `mutations.ts`, `actions.ts` (only if it calls an outside service). Business rules live in `src/convex/model/<feature>/`.
- **Auth:** every public function that returns or changes private data derives the user on the server (`authComponent`). Never accept a `userId`, role or email argument for authorization.
- **Tenant scope:** institute functions take `instituteId: v.id("institutes")` as their first argument and call the access guard (`requireMember`, T-015) before anything else. Another institute's data, or a document whose `instituteId` doesn't match, is reported as **not found**.
- **Validation:** every function declares `args` (and `returns` where practical) with Convex validators. Check string lengths and integer money in the handler.
- **Errors:** throw `ConvexError` with a short, user-safe message (`"Not found"`, `"Not allowed"`, or a field message). Never include internals.
- **Pagination:** `.paginate(paginationOpts)` with `usePaginatedQuery` in the UI. Never return unbounded lists.
- **Times:** numbers (ms since epoch, UTC) in the backend. The UI formats them in the institute's timezone.
- **Money:** `{ amountMinor, currency }`, integers only.
- **Idempotency:** a mutation is one transaction. For actions a user may double-submit (record payment, submit test, post doubt), the client sends a `clientRequestId` and the mutation ignores a repeat for the same user and id.
- **Rate limits:** `@convex-dev/rate-limiter` inside the mutation (see `docs/architecture/security.md`).
- **Async work:** `ctx.scheduler.runAfter(0, internal.<feature>.<fn>, args)` from a mutation, or a cron. Scheduled functions are `internal*` and can't be called from the browser.
- **Live data:** queries are reactive. Don't build polling.
- **HTTP routes** (`src/convex/http.ts`) are only for webhooks (Resend) and public links (parent reports), and the Better Auth routes the template registers.

## Planned functions by area

Roles: O = owner, A = admin, E = educator, As = assistant, S = student, P = parent. "own" means only the caller's own records, or their child's for P. Names are a guide; settle exact names in the task.

### Account and institutes
| Function | Who | Purpose |
| --- | --- | --- |
| `profiles.queries.me` | any signed-in user | Profile, memberships, minor flag, pending consents |
| `profiles.mutations.complete` / `update` | any | DOB (once, then admin-only), locale |
| `privacy.mutations.requestExport` | any | Schedule a data export; download link when ready |
| `privacy.mutations.createDataRequest` | any | Erasure, correction, grievance, nomination |
| `institutes.mutations.create` | adult | Create an institute; caller becomes owner |
| `institutes.queries.get`, `institutes.mutations.updateSettings` | read: members; write: O |  |
| `members.queries.list`, `members.mutations.revoke` / `changeRole` | O, A | The last owner can't be removed or demoted |
| `invites.mutations.create` / `revoke`, `invites.mutations.accept` | create: O, A; accept: invitee | Link shareable on WhatsApp; email when the invitee has one |
| `batches.mutations.join` | any | Join by batch invite code |
| `audit.queries.list` | O |  |
| `privacy.queries.listRequests`, `privacy.mutations.resolveRequest` | O |  |

### Batches, schedule, attendance
| Function | Who |
| --- | --- |
| `batches.queries.list` / `get` | members (scoped) |
| `batches.mutations.create` / `archive` | O, A |
| `batches.mutations.update`, `batches.mutations.rotateInviteCode` | O, A, E (assigned) for edit; O, A for rotate |
| `enrolment.queries.listStudents`, `enrolment.actions.importCsv` | O, A, E (read) |
| `schedule.mutations.upsertSchedule`, `schedule.queries.sessions` | write: O, A, E; read: members (scoped) |
| `attendance.mutations.markSession` (bulk) | E, As (assigned), A |
| `attendance.queries.forStudent` | O, A, E, S own, P own |

### Consent and guardians
| Function | Who |
| --- | --- |
| `notices.queries.current` | public |
| `guardians.mutations.requestConsent` | S (minor), A |
| `guardians.mutations.confirm` (token) | adult parent |
| `consents.queries.list`, `consents.mutations.grant` | O, A, S own, P own |
| `consents.mutations.withdraw` | grantor or subject (adult) |

### Content and announcements
| Function | Who |
| --- | --- |
| `files.mutations.uploadUrl`, `files.mutations.save` (checks type and size) | E, A; S for doubt images only |
| `content.queries.list` / `content.mutations.create` / `update` / `remove` | write: E, A; read: scoped |
| `announcements.queries.list`, `announcements.mutations.post` | write: E, A; read: scoped |

### Fees
| Function | Who |
| --- | --- |
| `fees.mutations.upsertPlan`, `fees.queries.plans` | O, A |
| `fees.queries.invoices` | O, A, As; S/P own |
| `fees.mutations.recordPayment` (idempotent) | O, A, As |
| `fees.queries.receipt` | O, A, As, S/P own |

### Assessments
| Function | Who |
| --- | --- |
| `topics.queries.list` | any member |
| `questions.*`, `questions.actions.import` | E, A |
| `tests.*`, `tests.mutations.publish` | E, A |
| `attempts.mutations.startOrResume` | S (enrolled) |
| `attempts.mutations.saveAnswer` (autosave) | S own |
| `attempts.mutations.submit` (idempotent) | S own |
| `results.queries.forTest` | E, A; S own after close |
| `analytics.queries.batch` | E, A |

### Doubts
| Function | Who |
| --- | --- |
| `doubts.queries.similar` (open doubts on the same target, for "Me too") | S |
| `doubts.mutations.post` (requires target and `whatTried`) | S |
| `doubts.mutations.meToo` | S |
| `doubts.queries.groups` (grouped and priority-sorted) | E, A |
| `doubts.mutations.groupAction` (`reply`, `cover_in_class`, `meet_in_person`, `link_resource`, `resolve`) | E, A |
| `answerBank.queries.suggestions` (with match reasons) | E, A |
| `doubts.mutations.feedback` (`got_it`, `still_confused`) | S own |

### Homework and signals
| Function | Who |
| --- | --- |
| `homework.*` | E, A (write); S scoped (read) |
| `homework.mutations.nextHint` (only after an attempt) | S |
| `homework.mutations.submit` | S own |
| `homework.queries.checking` (column view), `homework.mutations.mark` | E, A |
| `briefs.queries.nextClass` | E, A |
| `signals.queries.forStudent` | E, A; S/P own (simplified) |

### Optional AI (off by default)
| Function | Who |
| --- | --- |
| `modelSuggestions.mutations.decide` (Layer 2 accept or reject) | E, A |
| `ai.actions.draft` (Layer 3, educator drafting; refuses when disabled) | E, A, O |
| `ai.queries.usage` | O |

### Public
| Route | Purpose |
| --- | --- |
| HTTP action `GET /reports/:token` (or a public query behind a SvelteKit page) | Read-only parent report; token is random 32 bytes, stored hashed, 14-day expiry |
| `POST /resend-webhook` (template) | Email delivery events |
