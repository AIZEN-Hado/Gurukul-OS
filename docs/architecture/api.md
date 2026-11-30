# API

REST over JSON, versioned under `/v1`, built with Hono + `@hono/zod-openapi`. Request and response schemas live in `packages/shared` and are reused by the web client, so there are no hand-written duplicate types.

## Conventions

- **Auth:** `Authorization: Bearer <supabase-jwt>` on everything except `GET /health` and public report links (`/v1/public/reports/:token`).
- **Tenant scope:** institute resources are under `/v1/institutes/:instituteId/...`. Middleware loads the membership, so a resource from another institute returns **404** (not 403, to avoid leaking existence).
- **Validation:** zod on params, query and body. Unknown fields are rejected (`strict`).
- **Errors:** RFC 9457 `application/problem+json`: `{ type, title, status, detail, instance, errors? }`. Never include stack traces or SQL in production responses.
- **Pagination:** cursor based, `?limit=50&cursor=<opaque>` → `{ items, nextCursor }`. Max limit 200.
- **Times:** ISO 8601 UTC in the API; the client formats in the institute timezone.
- **Money:** `{ amountMinor: number, currency: "INR" }`.
- **Idempotency:** `Idempotency-Key` header on payment recording, invites, homework and test submit, and doubt posting. Keys are stored for 24 hours.
- **Rate limits:** per user and per IP. AI endpoints are stricter (see security doc). A `429` includes `Retry-After`.
- **Async work:** jobs (signals refresh, reports, emails) run in pg-boss; endpoints return results from the latest computed data.
- **OpenAPI:** served at `/openapi.json` in non-production.

## Endpoints (v1)

Roles: O = owner, A = admin, E = educator, As = assistant, S = student, P = parent. "own" means only the caller's own records, or their child's for P.

### Account
| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/v1/me` | any | Profile, memberships, minor flag, pending consents |
| PATCH | `/v1/me` | any | Name, DOB (once, then admin-only), locale |
| GET | `/v1/me/export` | any | Start a data export job, then download link by email or polling |
| POST | `/v1/me/data-requests` | any | Erasure, correction, grievance, nomination |
| POST | `/v1/institutes` | adult | Create institute |
| POST | `/v1/invites/:token/accept` | any | Accept a staff invite |
| POST | `/v1/batches/join` | any | Join by batch invite code `{ code }` |

### Institute
| Method | Path | Who |
| --- | --- | --- |
| GET/PATCH | `/v1/institutes/:id` | read: members; write: O |
| GET/POST/DELETE | `/v1/institutes/:id/members`, `/members/:memberId` | O, A |
| POST | `/v1/institutes/:id/invites` | O, A |
| GET | `/v1/institutes/:id/audit-log` | O |
| GET/PATCH | `/v1/institutes/:id/data-requests[/:reqId]` | O |

### Batches, schedule, attendance
| Method | Path | Who |
| --- | --- | --- |
| GET/POST | `/v1/institutes/:id/batches` | list: members (scoped); create: O, A |
| GET/PATCH | `/v1/institutes/:id/batches/:batchId` | O, A, E (assigned) |
| POST | `.../batches/:batchId/invite-code/rotate` | O, A |
| GET/POST | `.../batches/:batchId/students`, `POST .../students/import` (CSV) | O, A, E (read) |
| GET/POST/PATCH | `.../batches/:batchId/schedules` | O, A, E |
| GET | `.../sessions?from&to&batchId` | members (scoped) |
| PUT | `.../sessions/:sessionId/attendance` (bulk) | E, As, A |
| GET | `.../students/:userId/attendance` | O, A, E, S own, P own |

### Consent and guardians
| Method | Path | Who |
| --- | --- | --- |
| GET | `/v1/notices?purpose&locale` | public |
| POST | `/v1/institutes/:id/guardians/requests` | S (minor), A (sends the parent email) |
| POST | `/v1/guardian-requests/:token/confirm` | adult parent |
| GET/POST | `/v1/institutes/:id/consents?subjectUserId` | O, A, S own, P own |
| POST | `.../consents/:consentId/withdraw` | grantor or subject (adult) |

### Content and announcements
| Method | Path | Who |
| --- | --- | --- |
| POST | `.../uploads` → `{ uploadUrl, fileKey }` (presigned PUT) | E, A, S (doubt images only) |
| GET/POST/PATCH/DELETE | `.../content`, `.../content/:itemId` | write: E, A; read: scoped |
| GET | `.../content/:itemId/download` → `{ url }` (presigned GET, 5 minutes) | scoped |
| GET/POST | `.../announcements` | write: E, A; read: scoped |

### Fees
| Method | Path | Who |
| --- | --- | --- |
| GET/POST/PATCH | `.../fee-plans` | O, A |
| GET | `.../invoices?status&batchId&studentId` | O, A, As; S/P own |
| POST | `.../invoices/:invoiceId/payments` (idempotent) | O, A, As |
| GET | `.../payments/:paymentId/receipt` | O, A, As, S/P own |

### Assessments
| Method | Path | Who |
| --- | --- | --- |
| GET | `/v1/topics?exam&subject` | any |
| GET/POST/PATCH | `.../questions`, `POST .../questions/import` | E, A |
| GET/POST/PATCH | `.../tests`, `POST .../tests/:testId/publish` | E, A |
| POST | `.../tests/:testId/attempts` (start or resume) | S (enrolled) |
| PUT | `.../attempts/:attemptId/answers/:questionId` (autosave) | S own |
| POST | `.../attempts/:attemptId/submit` (idempotent) | S own |
| GET | `.../tests/:testId/results` | E, A; S own after close |
| GET | `.../batches/:batchId/analytics` | E, A |

### Doubts
| Method | Path | Who |
| --- | --- | --- |
| GET | `.../doubts/similar?targetType&targetId&q` (existing open doubts, for "Me too") | S |
| POST | `.../doubts` (requires target and `whatTried`) | S |
| POST | `.../doubts/:doubtId/me-too` | S |
| GET | `.../doubt-groups?batchId&status` (grouped and priority-sorted) | E, A |
| POST | `.../doubt-groups/:groupKey/actions` `{ action: reply / cover_in_class / meet_in_person / link_resource / resolve, … }` | E, A |
| GET | `.../answer-bank/suggestions?doubtId` (with match reasons) | E, A |
| POST | `.../doubts/:doubtId/feedback` `{ outcome: got_it / still_confused }` | S own |

### Homework and signals
| Method | Path | Who |
| --- | --- | --- |
| GET/POST/PATCH | `.../homework` | E, A (write); S scoped (read) |
| POST | `.../homework-items/:itemId/hints/next` (only after an attempt) | S |
| PUT | `.../homework-items/:itemId/submission` | S own |
| GET | `.../homework-items/:itemId/checking` (column view) | E, A |
| PATCH | `.../homework-submissions/:id` `{ mark, comment }` | E, A |
| GET | `.../sessions/:sessionId/brief` (next-class brief) | E, A |
| GET | `.../students/:userId/signals` (mastery, at-risk reasons, revision list) | E, A; S/P own (simplified) |

### Optional AI (off by default)
| Method | Path | Who |
| --- | --- | --- |
| POST | `.../model-suggestions/:id/decision` (Layer 2 accept or reject) | E, A |
| POST | `.../ai/drafts` (Layer 3, educator drafting; 404 when disabled) | E, A, O |
| GET | `.../ai/usage?month=YYYY-MM` | O |

### Public
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness and DB ping |
| GET | `/v1/public/reports/:token` | Read-only parent report; token is random 32 bytes, stored hashed, 14-day expiry |
