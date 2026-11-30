# Data model

Postgres (Supabase), all app tables in schema **`app`**. Drizzle schema in `packages/db/src/schema/` is the source of truth. This doc describes intent; if the two disagree, fix whichever is wrong in the same PR.

## Conventions

- Primary keys: `id uuid default gen_random_uuid()`. `users.id` equals the Supabase Auth user id.
- Every tenant-owned table has `institute_id uuid not null references institutes(id)` and an index starting with `institute_id`.
- Timestamps: `created_at timestamptz default now()`, `updated_at timestamptz` (trigger or set in repos). Soft delete with `deleted_at` only where noted.
- Money: `amount_minor bigint` + `currency char(3)`. Never floats.
- Enums: Postgres enums or `text` with a check constraint. Mirror them as zod enums in `packages/shared`.
- RLS is **enabled on every table with no policies**, so the Supabase Data API sees nothing. The API connects with a server role.
- JSON columns (`jsonb`) only for genuinely variable structures (options, marking scheme snapshot, AI input and output).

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
  institutes ||--o{ ai_drafts : generates
  ai_drafts ||--o| corrections : reviewed_as
  users ||--o{ consents : subject_of
  institutes ||--o{ fee_plans : defines
  fee_plans ||--o{ invoices : bills
  invoices ||--o{ payments : settled_by
```

## Tables

### Identity and tenancy
| Table | Key columns |
| --- | --- |
| `institutes` | `id`, `name`, `slug` unique, `country` (ISO-2), `timezone` (IANA), `currency`, `default_locale`, `exam_focus`, `settings jsonb` (e.g. `assistants_can_approve`, `few_shot_enabled`), `ai_monthly_budget_usd numeric(8,2)`, `upi_id` (nullable), `created_at` |
| `users` | `id` (= auth uid), `email`, `phone` (nullable), `full_name`, `date_of_birth date`, `preferred_locale`, `created_at`, `deleted_at`, `anonymised_at` |
| `memberships` | `id`, `institute_id`, `user_id`, `role` enum(`owner`,`admin`,`educator`,`assistant`,`student`,`parent`), `status` enum(`active`,`invited`,`revoked`), unique (`institute_id`,`user_id`,`role`) |
| `invites` | `id`, `institute_id`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at`, `created_by` |
| `guardianships` | `id`, `institute_id`, `parent_user_id`, `student_user_id`, `relationship`, `verified_at`, `verification_method` enum(`email_link_adult_account`,`offline_form`,`other`), `evidence_file_key` |

### Teaching
| Table | Key columns |
| --- | --- |
| `batches` | `id`, `institute_id`, `name`, `exam`, `start_date`, `end_date`, `invite_code` unique, `archived_at` |
| `batch_educators` | `batch_id`, `user_id`, `subject`; PK (`batch_id`,`user_id`,`subject`) |
| `enrollments` | `id`, `institute_id`, `batch_id`, `student_user_id`, `status` enum(`pending_consent`,`active`,`left`), `joined_at` |
| `topics` | `id`, `institute_id` (null = global seed), `exam`, `subject`, `parent_id`, `name`, `path ltree or text`, `sort` |
| `schedules` | `id`, `institute_id`, `batch_id`, `rrule text`, `start_time`, `duration_min`, `subject`, `educator_id`, `mode`, `location_or_url` |
| `sessions` | `id`, `institute_id`, `batch_id`, `schedule_id` (nullable), `starts_at`, `ends_at`, `subject`, `topic_id`, `educator_id`, `status` |
| `attendance` | `session_id`, `student_user_id`, `institute_id`, `status` enum(`present`,`absent`,`late`,`excused`), `marked_by`, `marked_at`; PK (`session_id`,`student_user_id`) |
| `content_items` | `id`, `institute_id`, `batch_id` (nullable), `topic_id`, `kind` enum(`file`,`link`,`video_link`,`note`), `title`, `file_key`, `mime`, `size_bytes`, `url`, `body_md`, `created_by` |
| `announcements` | `id`, `institute_id`, `batch_ids uuid[]`, `title`, `body_md`, `send_email bool`, `created_by`, `created_at` |

### Assessment
| Table | Key columns |
| --- | --- |
| `questions` | `id`, `institute_id`, `type` enum(`mcq_single`,`mcq_multi`,`integer`,`numeric`,`short_answer`), `stem_md`, `options jsonb` ([{id,text_md}]), `answer jsonb` ({optionIds} / {value} / {value,tolerance} / {rubric_md}), `solution_md`, `difficulty smallint`, `source` enum(`manual`,`ai`,`import`), `status` enum(`draft`,`approved`,`retired`), `ai_draft_id`, `created_by`, `stem_hash` (for duplicate detection) |
| `question_topics` | `question_id`, `topic_id` |
| `tests` | `id`, `institute_id`, `title`, `duration_min`, `opens_at`, `closes_at`, `marking_scheme jsonb` (snapshot), `shuffle_options`, `status` enum(`draft`,`published`,`closed`), `created_by` |
| `test_batches` | `test_id`, `batch_id` |
| `test_questions` | `test_id`, `question_id`, `section`, `position`, `marks_correct`, `marks_wrong`, `marks_unanswered`, `question_snapshot jsonb` (frozen at publish) |
| `attempts` | `id`, `institute_id`, `test_id`, `student_user_id`, `started_at`, `deadline_at`, `submitted_at`, `score numeric`, `status` enum(`in_progress`,`submitted`,`graded`) |
| `attempt_answers` | `attempt_id`, `question_id`, `response jsonb`, `is_correct`, `marks numeric`, `graded_by` enum(`auto`,`educator`,`educator_ai_assisted`), `time_spent_s`, `updated_at` |

### Doubts
| Table | Key columns |
| --- | --- |
| `doubts` | `id`, `institute_id`, `batch_id`, `student_user_id`, `question_id` (nullable), `body_md`, `image_key`, `status` enum(`open`,`drafted`,`answered`,`closed`), `safety_flag` |
| `doubt_replies` | `id`, `institute_id`, `doubt_id`, `author_user_id`, `body_md`, `ai_draft_id` (nullable), `created_at` |

### AI and learning loop
| Table | Key columns |
| --- | --- |
| `ai_drafts` | `id`, `institute_id`, `kind` enum(`question`,`solution`,`solver_check`,`doubt_reply`,`grade_suggestion`,`test_feedback`,`parent_report`), `target_type`, `target_id`, `prompt_task`, `prompt_version`, `provider`, `model`, `input_redacted jsonb`, `output jsonb`, `flags text[]` (e.g. `solver_disagrees`), `status` enum(`queued`,`pending_review`,`approved`,`edited`,`rejected`,`failed`), `reviewer_id`, `reviewed_at`, `final_output jsonb`, `tokens_in`, `tokens_out`, `cost_usd numeric(10,6)`, `latency_ms`, `created_at` |
| `corrections` | `id`, `institute_id`, `ai_draft_id`, `decision` enum(`approved`,`edited`,`rejected`), `reason_tags text[]`, `diff jsonb`, `edit_distance int`, `training_eligible bool default false`, `eligibility_reason text`, `created_at` |
| `dataset_snapshots` | `id`, `created_at`, `filter jsonb`, `row_count`, `object_key`, `manifest jsonb` (Phase 4) |
| `models` | `id`, `name`, `version`, `task`, `metrics jsonb`, `artifact_key`, `status` enum(`candidate`,`shadow`,`active`,`retired`), `approved_by`, `approved_at` (Phase 4) |

### Fees
| Table | Key columns |
| --- | --- |
| `fee_plans` | `id`, `institute_id`, `batch_id`, `name`, `total_minor`, `currency`, `instalments jsonb` ([{due_date, amount_minor}]) |
| `invoices` | `id`, `institute_id`, `student_user_id`, `fee_plan_id`, `instalment_no`, `amount_minor`, `currency`, `due_date`, `status` enum(`due`,`partial`,`paid`,`waived`,`overdue`) |
| `payments` | `id`, `institute_id`, `invoice_id`, `amount_minor`, `currency`, `method` enum(`cash`,`upi`,`bank`,`razorpay`,`other`), `reference`, `paid_at`, `recorded_by`, `receipt_no` (per-institute sequence) |

### Privacy and audit
| Table | Key columns |
| --- | --- |
| `notices` | `id`, `purpose` enum(`service`,`ai_improvement`,`communications`), `locale`, `version`, `body_md`, `published_at` |
| `consents` | `id`, `institute_id`, `subject_user_id`, `granted_by_user_id`, `purpose`, `notice_id`, `method` enum(`self`,`parent_online`,`parent_offline_form`), `status` enum(`granted`,`declined`,`withdrawn`), `granted_at`, `withdrawn_at`, `evidence_file_key` |
| `data_requests` | `id`, `institute_id` (nullable), `user_id`, `type` enum(`access`,`correction`,`erasure`,`grievance`,`nomination`), `details`, `status` enum(`open`,`in_progress`,`done`,`rejected`), `due_at`, `resolved_at`, `resolution_note` |
| `audit_log` | `id bigserial`, `institute_id`, `actor_user_id`, `action` (e.g. `payment.create`), `entity_type`, `entity_id`, `metadata jsonb` (no secrets, minimal PII), `ip inet`, `user_agent`, `created_at`. **Retain at least 1 year** (DPDP Rule 6). Insert-only; no update or delete grants. |

## Rules derived from the data model

- **Snapshots freeze history:** the test marking scheme and question snapshot at publish, and the notice version on consent. Editing the source never rewrites the past.
- **Erasure = anonymise, not cascade delete:**
  - Null or replace personal fields (`full_name` → "Deleted user", email → hash).
  - Delete files and doubt images.
  - Keep `payments` and `audit_log` rows with minimal identifiers for their legal retention.
  - Details in `docs/compliance/dpdp.md`.
- **Minor status is computed** from `date_of_birth` and the current date, never stored.
- **Indexes:**
  - `(institute_id, …)` on all tenant tables
  - `attempt_answers(attempt_id)`
  - `ai_drafts(institute_id, status, kind)`
  - `consents(subject_user_id, purpose)`
  - `audit_log(institute_id, created_at)`
