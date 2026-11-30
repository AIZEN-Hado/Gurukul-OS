# Features and acceptance criteria

Each feature has an F-number used by `context/TASKS.md`. "AC" means acceptance criteria. A feature is done only when every AC passes and has a test (unit, integration or e2e as noted in `docs/implementation/testing.md`).

Global AC for every feature:
- Works on a 360px-wide phone screen and on desktop.
- Every string goes through i18n (English first; Hindi keys may fall back to English).
- Every write is permission-checked (`docs/architecture/security.md`) and writes an `audit_log` row when it touches personal data, money, consent or roles.
- Cross-tenant access returns 404.
- Loading, empty and error states exist.

---

## Phase 0: Foundations

### F-01 Sign in and profile
- Email OTP sign-in; Google sign-in when configured.
- First sign-in completes a profile: full name, date of birth (required), preferred language.
- AC:
  - A user with DOB under 18 is flagged `is_minor` (computed from DOB at request time, never stored as a boolean that goes stale).
  - Sign-out clears the session.
  - Auth tokens are never stored in `localStorage` in a way readable by third-party scripts. There are no third-party scripts at all.

## Phase 1: Run an institute

### F-02 Institute onboarding and settings
- An adult user creates an institute: name, country, timezone, currency, default locale, exam focus (JEE, NEET, boards, other).
- AC:
  - The creator becomes `owner`.
  - Settings are editable by the owner.
  - Timezone drives every displayed date and time.
  - Currency drives every amount.
  - A minor cannot create an institute.

### F-03 Members and invites
- Owner or admin invites educators, admins and assistants by email.
- The invite link expires in 7 days and is single use.
- AC:
  - Accepting the link adds a membership with the invited role.
  - Revoking removes access immediately; the next API call returns 403.
  - The last owner cannot be removed or demoted.

### F-04 Batches
- CRUD for batches: name, exam, subjects, start and end dates, capacity (optional).
- Assign educators per subject. Archive instead of delete.
- AC:
  - Educators see only their batches unless they are admin or owner.
  - Archived batches are read-only and hidden by default.

### F-05 Student enrolment
- Each batch has an invite code and link (rotatable).
- Students join with the code after sign-in.
- Admins can CSV-import students (name, email, DOB, parent email). Imported students get an email invite.
- AC:
  - Students under 18 are routed to the parent-consent flow (F-06) before they can see batch content.
  - CSV import reports per-row errors without importing half a row.
  - Rotating the code invalidates the old one.

### F-06 Notices and consent
- Versioned privacy notices per purpose and locale (English, Hindi):
  - `service`: required to use the product
  - `ai_improvement`: optional; lets de-identified corrections and content enter training data
  - `communications`: optional; email and report sends
- Adults consent for themselves.
- For minors, a parent or guardian consents (see `docs/compliance/dpdp.md` for the flow): the parent gets an email link, signs in or signs up as an adult, confirms the relationship, and grants or declines each purpose.
- The institute may instead record offline consent (signed admission form) with an uploaded scan as evidence. It is marked as such.
- Anyone can withdraw a consent from settings as easily as it was given.
- AC:
  - Each consent row stores subject, grantor, purpose, notice version, method, timestamp, and withdrawal timestamp.
  - Withdrawing `ai_improvement` excludes that person's future corrections and content from datasets and marks past rows ineligible.
  - Until `service` consent exists for a minor, that student sees only a "waiting for parent consent" screen.

### F-07 Syllabus
- A seeded topic tree for JEE Main and JEE Advanced: subject → chapter → topic.
- Institutes can add their own topics; global seed topics are read-only.
- AC: questions, content, sessions and analytics can be tagged with a topic.

### F-08 Timetable and sessions
- Recurring weekly schedule per batch plus one-off sessions: time, subject, topic, educator, mode (offline room or online link).
- AC:
  - Students see today's and this week's classes.
  - Recurrence edits apply to future sessions only.
  - Times are shown in the institute's timezone.

### F-09 Attendance
- The educator marks present, absent or late per session in under 30 seconds for 60 students: all present by default, tap to change.
- Students and parents see their own attendance percentage.
- AC:
  - Marking works with a flaky connection: the request retries and the UI shows sync state.
  - Edits after 48 hours require an admin and are audited.

### F-10 Content library
- Upload PDFs and images (max 25 MB each) to private storage, or add links (YouTube unlisted, Drive, web), per batch and topic.
- AC:
  - Uploads use presigned URLs with server-checked type and size.
  - Downloads use short-lived presigned GET URLs.
  - Students see only content for their batches.

### F-11 Announcements
- Post to one or more batches. Optional email to students and parents (only those with `communications` consent).
- A "Share on WhatsApp" button opens `https://wa.me/?text=` with prefilled text (free, no API).
- AC:
  - Email sends run through the job queue with retry.
  - Each send is recorded.
  - No WhatsApp Business API in v1.

### F-12 Fees
- Fee plans per batch: total, instalments and due dates. Invoices are generated per enrolled student.
- Record payments: cash, UPI, bank, other. Partial payments allowed.
- Shows a UPI QR / `upi://pay` deep link built from the institute's own UPI ID.
- Dues list with filters. Printable receipt page.
- AC:
  - Amounts are integers in minor units.
  - Recording or editing a payment is audited.
  - Parents see their child's dues.
  - GurukulOS never receives the money (ADR-0007).

### F-13 Data rights and audit
- Any user can download their data (JSON in a zip) and request erasure or correction.
- Grievance form with an SLA timer visible to the owner.
- Owner sees the audit log with filters.
- AC:
  - Export contains everything linked to the user.
  - Erasure anonymises personal fields but keeps legally required records (fee payments, audit log) for their retention period, with personal fields minimised. See `docs/compliance/dpdp.md`.
  - Requests and outcomes are logged.

## Phase 2: Assessments

### F-20 Question bank
- Types:
  - `mcq_single`
  - `mcq_multi` (one or more correct)
  - `integer`
  - `numeric` (decimal with tolerance)
  - `short_answer` (text, rubric)
- Fields:
  - stem and solution in Markdown + LaTeX (KaTeX), with images
  - options
  - answer
  - topic(s), difficulty 1 to 5
  - source (`manual`, `ai`, `import`)
  - status (`draft`, `approved`)
- AC:
  - The editor shows a live preview.
  - Invalid LaTeX shows an inline error and doesn't crash.
  - Only `approved` questions can be added to tests.
  - Duplicate detection warns on a near-identical stem.

### F-21 Test builder
- Sections, question order, shuffle options, duration, availability window, batches.
- Marking presets:
  - **JEE Main:** +4 / −1 for MCQ, +4 / 0 for numeric
  - **JEE Advanced:** configurable per section, including partial marking for multi-correct
  - **Custom**
- AC:
  - The preset applied is stored on the test (a snapshot, so later preset edits don't change past results).
  - A test can't be published with zero questions.

### F-22 Test taking
- Timer, question palette (answered, unanswered, marked for review), every answer autosaved, resume after a disconnect, explicit submit, auto-submit at time-out.
- AC:
  - Killing the browser mid-test and reopening resumes with all answers and the remaining time (server-authoritative timer).
  - Answers after the deadline are rejected.
  - Tab-switch counting is off by default, disclosed if on (see DPDP doc).

### F-23 Grading and results
- Objective types graded automatically on submit. Short answers go to educator grading (with F-35 suggestions).
- Results: score, rank within batch, percentile, topic-wise accuracy, time per question. Solutions are shown after the window closes.
- AC:
  - Grading is deterministic and unit-tested for every marking rule, including JEE Advanced partial marking.
  - Re-grading after an answer-key fix updates scores and ranks and logs the change.

### F-24 Batch analytics
- Per batch: weakest topics, most-missed questions, score trend per student and batch, attendance vs score.
- AC: computed in SQL or in jobs; a page loads in under 1 second for a 200-student batch with 50 tests (seeded benchmark).

### F-25 Question import
- CSV and a Markdown format (documented in-app) with LaTeX.
- AC: dry-run preview with per-row errors. Imported questions land as `draft`.

## Phase 3: AI inside structure

The design for all of these is in `docs/architecture/ai-system.md`.

### F-30 AI core
- Provider adapters (Anthropic default, OpenAI optional), task registry, versioned prompts, structured output validated with zod, PII scrubber, child-safety system prompt, per-institute and global budgets, every call logged to `ai_drafts`.
- AC:
  - With `AI_PROVIDER` unset or the budget exhausted, AI buttons are disabled with a clear message, and nothing crashes.
  - The scrubber has unit tests.
  - No AI call is made from the browser.

### F-31 Review queue
- A list of pending drafts filterable by kind, batch and topic. Approve, edit-then-approve, or reject with reason tags (`wrong_answer`, `wrong_concept`, `unclear`, `off_syllabus`, `too_easy`, `too_hard`, `formatting`, `unsafe`, `other`). Side-by-side diff. Bulk approve for questions.
- AC:
  - Approval publishes the target object (question, reply, report) atomically.
  - Every decision creates a `corrections` row (an approval with no edits is still recorded).
  - Assistants can't approve unless the institute setting allows it.

### F-32 AI question generation
- Input: topic(s), type, difficulty, count (max 10 per request), optional source notes (an uploaded PDF's text or pasted text).
- Output: questions with answer and full solution.
- Every generated question gets an **independent solver check**: a separate call solves it without seeing the draft's answer. A mismatch flags the draft `solver_disagrees`.
- AC:
  - Drafts land in the review queue, never directly in the bank.
  - Flagged drafts are sorted first and visibly marked.
  - Cost per generated question is shown.

### F-33 Solution drafts
- For an existing question without a solution, draft a step-by-step solution in Markdown + LaTeX.
- AC: the solution's final answer must equal the stored answer, or the draft is flagged.

### F-34 Doubt desk
- A student posts a doubt (text and/or a photo of a problem) to a batch.
- An AI draft reply is created for the assigned educator. The educator approves or edits, or replies from scratch.
- The student sees the reply with the label **"Answered by ‹educator›. Drafted with AI assistance."** where AI was used.
- AC:
  - Students never see an unreviewed draft.
  - Photos are sent to the model only after EXIF metadata is stripped.
  - Doubts flagged by the safety filter go to the educator with a warning and get no AI draft.
  - Median time to an answer is shown to the owner.

### F-35 Short-answer grading assist
- The AI suggests "award credit" with a short reason for a student answer judged equivalent to the rubric. It can only suggest adding credit, never removing it, and the educator confirms.
- AC: suggestions below the confidence threshold are not shown. The educator's decision is logged as a correction.

### F-36 Post-test feedback drafts
- Per student after a test: two or three strengths, two or three topics to revise, and specific practice suggestions from the bank.
- AC: produced as drafts in bulk and reviewed per batch, with approve-all available after a spot check.

### F-37 Parent report drafts
- Weekly per student: attendance, tests, trend and one educator note. Sent by email (with `communications` consent) or shared via a WhatsApp link to a read-only report page with a 14-day token.
- AC: reports never include other students' data except batch-level aggregates (rank and percentile allowed). Report links expire.

### F-38 Few-shot memory
- When drafting, the AI includes up to 3 recent approved or edited examples from the same institute, kind and topic.
- AC:
  - Examples come only from the same institute.
  - Examples are de-identified.
  - Turning this off per institute works.

### F-39 AI usage and budgets
- Owner dashboard showing drafts per kind, approval rate, edit distance trend, and spend this month vs budget.
- AC:
  - Hard stop at the budget.
  - Warning emails to the owner at 80% and 100%.
  - Global stop at `AI_GLOBAL_MONTHLY_BUDGET_USD`.
