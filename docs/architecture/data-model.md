# Data model

Convex database (ADR-0012). `src/convex/schema.ts` is the source of truth. This doc describes intent; if the two disagree, fix whichever is wrong in the same PR.

The tables below keep their planning names in `snake_case`. When you build one, translate it to Convex style: camelCase table and field names (`batch_educators` → `batchEducators`, `institute_id` → `instituteId`), Convex validators for types, and indexes named `by_<fields>`.

## Conventions

- **IDs:** Convex generates `_id` and `_creationTime` on every document. References are `v.id("table")`.
- **Users:** there is no app `users` table. Users, sessions and accounts live in the Better Auth component's own tables. Store a person as `userId: v.string()` (the Better Auth user `_id`). Profile fields GurukulOS needs and Better Auth doesn't have (date of birth, preferred locale, anonymised marker) go in a `profiles` table keyed by `userId` (T-014).
- **Tenancy:** every tenant-owned table has `instituteId: v.id("institutes")` and at least one index that starts with `instituteId`. Every read goes through an index (`.withIndex`), never `.filter`.
- **Timestamps:** `_creationTime` covers "created at". Other times are numbers (milliseconds since epoch, UTC), e.g. `startsAt`, `dueAt`. Dates without a time (date of birth, due dates) are `YYYY-MM-DD` strings. Soft delete with `deletedAt` only where noted.
- **Money:** `amountMinor: v.number()` (an integer) + `currency: v.string()` (ISO 4217). Never fractional values. Check integers in the mutation.
- **Enums:** `v.union(v.literal(...), ...)`, exported from `schema.ts` (as the template does with `otpChannelId`) and reused in function args.
- **Variable structures** (options, marking scheme snapshot, AI input and output) are nested `v.object` / `v.array` validators, not untyped blobs.
- **No `.collect()` on tables that grow.** Use `.take(n)` or `.paginate()`. Counters that a page needs often (supporters per doubt, attendance totals) are stored and updated in the same mutation, not recounted on every read.
- **Many-to-many links** (`batch_educators`, `test_batches`, `question_topics`) are small tables with an index on each side.
- **Files:** a stored file is `fileId: v.id("_storage")`. Its type and size come from the `_storage` system table.
- **Schema changes on a live deployment:** additive first; use `@convex-dev/migrations` (widen, migrate, narrow). See `docs/implementation/conventions.md`.

## Entity overview

```mermaid
erDiagram
  institutes ||--o{ memberships : has
  users ||--o{ memberships : has
  users ||--o{ guardianships : "parent of"
  institutes ||--o{ batches : runs
  batches ||--o{ batch_educators : taught_by
  batches ||--o{ enrollments : has
  batches ||--o{ sessions : schedules
  sessions ||--o{ attendance : records
  institutes ||--o{ topics : extends
  institutes ||--o{ questions : owns
  tests ||--o{ test_questions : contains
  questions ||--o{ test_questions : used_in
  tests ||--o{ attempts : taken_as
  attempts ||--o{ attempt_answers : has
  batches ||--o{ doubts : receives
  doubts ||--o{ doubt_replies : has
  doubts ||--o{ doubt_supporters : me_too
  homework ||--o{ homework_items : contains
  homework_items ||--o{ homework_submissions : receives
  users ||--o{ consents : subject_of
  institutes ||--o{ fee_plans : defines
  fee_plans ||--o{ invoices : bills
  invoices ||--o{ payments : settled_by
```

## Tables

### Identity and tenancy
| Table | Key columns |
| --- | --- |
| `institutes` | `id`, `name`, `slug` unique, `country` (ISO-2), `timezone` (IANA), `currency`, `default_locale`, `exam_focus`, `settings` object (e.g. priority weights, signal thresholds, `layer2_enabled`, `layer3_enabled`), `ai_monthly_budget_minor` (Layer 3 cap, integer cents). `country` selects the compliance profile (ADR-0011), `upi_id` (optional) |
| `profiles` | `user_id` (Better Auth user id, unique index), `date_of_birth` (`YYYY-MM-DD`), `preferred_locale`, `deleted_at`, `anonymised_at`. Name, email, phone and image stay on the Better Auth user |
| `memberships` | `id`, `institute_id`, `user_id`, `role` enum(`owner`,`admin`,`educator`,`assistant`,`student`,`parent`), `status` enum(`active`,`invited`,`revoked`), unique (`institute_id`,`user_id`,`role`) |
| `invites` | `id`, `institute_id`, `email` or `phone` (optional: phone-first users may have no real email), `role`, `token_hash`, `expires_at`, `accepted_at`, `created_by`. The link can be shared on WhatsApp |
| `guardianships` | `id`, `institute_id`, `parent_user_id`, `student_user_id`, `relationship`, `verified_at`, `verification_method` enum(`link_adult_account`,`offline_form`,`other`), `evidence_file_id` |

### Teaching
| Table | Key columns |
| --- | --- |
| `batches` | `id`, `institute_id`, `name`, `exam`, `start_date`, `end_date`, `invite_code` unique, `archived_at` |
| `batch_educators` | `batch_id`, `user_id`, `subject`; PK (`batch_id`,`user_id`,`subject`) |
| `enrollments` | `id`, `institute_id`, `batch_id`, `student_user_id`, `status` enum(`pending_consent`,`active`,`left`), `joined_at` |
| `topics` | `id`, `institute_id` (absent = global seed), `exam`, `subject`, `parent_id`, `name`, `path` (text, e.g. `physics/mechanics/kinematics`), `sort` |
| `schedules` | `id`, `institute_id`, `batch_id`, `rrule text`, `start_time`, `duration_min`, `subject`, `educator_id`, `mode`, `location_or_url` |
| `sessions` | `id`, `institute_id`, `batch_id`, `schedule_id` (nullable), `starts_at`, `ends_at`, `subject`, `topic_id`, `educator_id`, `status` |
| `attendance` | `session_id`, `student_user_id`, `institute_id`, `status` enum(`present`,`absent`,`late`,`excused`), `marked_by`, `marked_at`; PK (`session_id`,`student_user_id`) |
| `content_items` | `id`, `institute_id`, `batch_id` (optional), `topic_id`, `kind` enum(`file`,`link`,`video_link`,`note`), `title`, `file_id`, `url`, `body_md`, `created_by` (type and size come from `_storage`) |
| `announcements` | `id`, `institute_id`, `batch_ids` (array of ids), `title`, `body_md`, `send_email`, `created_by` |

### Assessment
| Table | Key columns |
| --- | --- |
| `questions` | `id`, `institute_id`, `type` enum(`mcq_single`,`mcq_multi`,`integer`,`numeric`,`short_answer`), `stem_md`, `options` ([{id,text_md}]), `answer` ({optionIds} / {value} / {value,tolerance} / {rubric_md}), `solution_md`, `difficulty` (1 to 5), `source` enum(`manual`,`ai`,`import`), `status` enum(`draft`,`approved`,`retired`), `ai_draft_id`, `created_by`, `stem_hash` (for duplicate detection) |
| `question_topics` | `question_id`, `topic_id` |
| `tests` | `id`, `institute_id`, `title`, `duration_min`, `opens_at`, `closes_at`, `marking_scheme` (snapshot object), `shuffle_options`, `status` enum(`draft`,`published`,`closed`), `created_by` |
| `test_batches` | `test_id`, `batch_id` |
| `test_questions` | `test_id`, `question_id`, `section`, `position`, `marks_correct`, `marks_wrong`, `marks_unanswered`, `question_snapshot` (frozen at publish) |
| `attempts` | `id`, `institute_id`, `test_id`, `student_user_id`, `started_at`, `deadline_at`, `submitted_at`, `score`, `status` enum(`in_progress`,`submitted`,`graded`) |
| `attempt_answers` | `attempt_id`, `question_id`, `response`, `is_correct`, `marks`, `graded_by` enum(`auto`,`educator`,`educator_ai_assisted`), `time_spent_s`, `updated_at` |

### Doubts, homework and signals
| Table | Key columns |
| --- | --- |
| `doubts` | `id`, `institute_id`, `batch_id`, `student_user_id`, `target_type` enum(`homework_item`,`test_question`,`question`,`session`,`topic`), `target_id`, `topic_id`, `body_md`, `what_tried_md` (required), `image_id`, `status` enum(`open`,`in_class`,`meet_in_person`,`answered`,`resolved`,`reopened`), `supporter_count` (kept in step with `doubt_supporters`). Search index on `body_md`, filtered by `institute_id` and `topic_id` |
| `doubt_supporters` | `doubt_id`, `student_user_id`; unique per pair, checked in the mutation ("Me too") |
| `doubt_replies` | `id`, `institute_id`, `doubt_id`, `author_user_id`, `body_md`, `audio_id`, `image_id`, `reused_from_reply_id` (optional). Search index on `body_md`, filtered by `institute_id` |
| `doubt_feedback` | `doubt_id`, `student_user_id`, `outcome` enum(`got_it`,`still_confused`) |
| `answer_bank` | Table over replies and solutions (Convex has no views): `institute_id`, `target_type`, `target_id`, `topic_id`, `body_md`, `times_reused`; search index on `body_md` filtered by `institute_id` and `topic_id` |
| `class_plan_items` | `id`, `institute_id`, `batch_id`, `session_id` (nullable = next session), `source` enum(`doubt_group`,`signal`,`manual`), `source_ref`, `note`, `done_at` |
| `homework` | `id`, `institute_id`, `title`, `due_at`, `created_by` |
| `homework_batches` | `homework_id`, `batch_id` |
| `homework_items` | `id`, `homework_id`, `question_id`, `position`, `hints` ([{order, body_md}]) |
| `homework_submissions` | `id`, `institute_id`, `homework_item_id`, `student_user_id`, `response`, `image_id`, `submitted_at`, `is_late`, `hints_used`, `auto_correct` (objective), `educator_mark`, `educator_comment`, `checked_by`, `checked_at` |
| `topic_mastery` | `institute_id`, `student_user_id`, `topic_id`, `attempted`, `correct`, `weighted_accuracy`, `updated_at` (refreshed by job) |
| `revision_schedule` | `institute_id`, `student_user_id`, `topic_id`, `box` (Leitner), `next_due` (`YYYY-MM-DD`) |

Text matching uses Convex search indexes (full-text with relevance ranking). There is no trigram similarity; see ADR-0012 for what that changes.

### Optional models and labels
| Table | Key columns |
| --- | --- |
| `model_suggestions` | `id`, `institute_id`, `model` (name@version), `target_type`, `target_id`, `suggestion`, `score`, `decision` enum(`accepted`,`rejected`,`ignored`), `decided_by`, `decided_at` (Layer 2 labels) |
| `ai_drafts` | Only for optional Layer 3: `id`, `institute_id`, `kind`, `requested_by`, `provider`, `model`, `input_redacted`, `output`, `final_output`, `status`, `tokens_in`, `tokens_out`, `cost_micro_usd` (integer) |
| `label_exports` | `id`, `filter`, `row_count`, `file_id`, `manifest` (Phase 4) |
| `models` | `id`, `name`, `version`, `task`, `metrics`, `artifact_file_id`, `status` enum(`candidate`,`shadow`,`active`,`retired`), `approved_by`, `approved_at` |

### Fees
| Table | Key columns |
| --- | --- |
| `fee_plans` | `id`, `institute_id`, `batch_id`, `name`, `total_minor`, `currency`, `instalments` ([{due_date, amount_minor}]) |
| `invoices` | `id`, `institute_id`, `student_user_id`, `fee_plan_id`, `instalment_no`, `amount_minor`, `currency`, `due_date`, `status` enum(`due`,`partial`,`paid`,`waived`,`overdue`) |
| `payments` | `id`, `institute_id`, `invoice_id`, `amount_minor`, `currency`, `method` enum(`cash`,`upi`,`bank`,`razorpay`,`other`), `reference`, `paid_at`, `recorded_by`, `receipt_no` (per-institute counter, incremented in the same mutation) |

### Privacy and audit
| Table | Key columns |
| --- | --- |
| `notices` | `id`, `purpose` enum(`service`,`ai_improvement`,`communications`), `locale`, `version`, `body_md`, `published_at` |
| `consents` | `id`, `institute_id`, `subject_user_id`, `granted_by_user_id`, `purpose`, `notice_id`, `method` enum(`self`,`parent_online`,`parent_offline_form`), `status` enum(`granted`,`declined`,`withdrawn`), `granted_at`, `withdrawn_at`, `evidence_file_id` |
| `data_requests` | `id`, `institute_id` (optional), `user_id`, `type` enum(`access`,`correction`,`erasure`,`grievance`,`nomination`), `details`, `status` enum(`open`,`in_progress`,`done`,`rejected`), `due_at`, `resolved_at`, `resolution_note` |
| `audit_log` | `id`, `institute_id`, `actor_user_id`, `action` (e.g. `payment.create`), `entity_type`, `entity_id`, `metadata` (no secrets, minimal PII). **Retain at least 1 year** (DPDP Rule 6). Insert-only: only `model/audit.ts` writes it, and no function updates or deletes it. Convex functions don't see the caller's IP, so it isn't stored |

## Rules derived from the data model

- **Snapshots freeze history:** the test marking scheme and question snapshot at publish, and the notice version on consent. Editing the source never rewrites the past.
- **Erasure = anonymise, not cascade delete:**
  - Null or replace personal fields (`full_name` → "Deleted user", email → hash).
  - Delete files and doubt images.
  - Keep `payments` and `audit_log` rows with minimal identifiers for their legal retention.
  - Details in `docs/compliance/dpdp.md`.
- **Minor status is computed** from `date_of_birth` and the current date, never stored.
- **Indexes** (start every tenant index with `instituteId`):
  - every tenant table: `by_institute` plus the fields its pages filter on
  - `attemptAnswers`: `by_attempt`
  - `doubts`: `by_institute_batch_status`, `by_target` (`instituteId`, `targetType`, `targetId`)
  - `consents`: `by_subject_purpose`
  - `auditLog`: `by_institute` (ordered by `_creationTime`)
