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
- **Idempotency:** `Idempotency-Key` header on payment recording, invites, AI generation requests and test submit. Keys are stored for 24 hours.
- **Rate limits:** per user and per IP. AI endpoints are stricter (see security doc). A `429` includes `Retry-After`.
- **Async work:** AI generation returns `202 { draftIds }`; the client polls `GET .../ai-drafts?ids=` or refetches the review queue.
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
| GET/POST | `.../doubts?batchId&status` | S create/own; E, A scoped |
| POST | `.../doubts/:doubtId/replies` | E, A |

### AI
| Method | Path | Who |
| --- | --- | --- |
| POST | `.../ai/questions:generate` → 202 | E, A |
| POST | `.../ai/solutions:draft` → 202 | E, A |
| GET | `.../ai-drafts?status=pending_review&kind&batchId` | E, A (As if allowed) |
| POST | `.../ai-drafts/:draftId/approve` `{ finalOutput? , reasonTags? }` | E, A |
| POST | `.../ai-drafts/:draftId/reject` `{ reasonTags, note? }` | E, A |
| POST | `.../ai-drafts:bulk-approve` `{ ids }` (questions only) | E, A |
| GET | `.../ai/usage?month=YYYY-MM` | O, A |

Doubt-reply, feedback, report and grade-suggestion drafts are created by jobs (on doubt creation, test close, weekly cron), not by direct endpoints.

### Public
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness and DB ping |
| GET | `/v1/public/reports/:token` | Read-only parent report; token is random 32 bytes, stored hashed, 14-day expiry |
