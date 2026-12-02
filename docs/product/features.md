# Features and acceptance criteria

Each feature has an F-number used by `context/TASKS.md`. "AC" means acceptance criteria. A feature is done only when every AC passes and has a test (unit, integration or e2e as noted in `docs/implementation/testing.md`).

Stack note (ADR-0012): GurukulOS is built on the owner's SvelteKit + Convex + Better Auth template. Where an AC below names a mechanism (a query, a job, a file link), use the Convex equivalent described in `docs/architecture/`. Many users sign in by phone only and have no real email, so anything sent "by email" also needs a link that can be shared on WhatsApp.

Global AC for every feature:
- Works on a 360px-wide phone screen and on desktop.
- Every string goes through i18n (English first; Hindi keys may fall back to English).
- Every write is permission-checked by the access guard (`docs/architecture/security.md`) and writes an audit log row when it touches personal data, money, consent or roles.
- Cross-tenant access returns 404.
- Loading, empty and error states exist.

---

## Phase 0: Foundations

### F-01 Sign in and profile
- Sign-in comes from the owner's template (ADR-0012): **phone OTP** for Indian mobiles (`+91`) and **email + password** with email verification. Google sign-in when configured (Q-2).
- Account pages (`/account`) come from the template: name, avatar, emails, phone number, password, delete account.
- First sign-in completes a GurukulOS profile: full name, date of birth (required), preferred language.
- AC:
  - A user below their institute's compliance-profile minor age (18 by default and in India) is treated as a minor. This is computed from DOB at request time and never stored as a boolean that goes stale.
  - Sign-out clears the session.
  - The session is a first-party `httpOnly` cookie (template); tokens are never stored in `localStorage`. There are no third-party scripts at all.
  - A phone-only account (placeholder `...@phone.invalid` email) is never sent email.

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
- Owner or admin invites educators, admins and assistants with an invite link, sent by email when the invitee has one, or shared on WhatsApp.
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
- Admins can CSV-import students (name, email, DOB, parent email). Imported students get an invite (email if they have one, otherwise a link for the institute to share).
- AC:
  - Students below the profile's minor age are routed to the guardian-consent flow (F-06) before they can see batch content.
  - CSV import reports per-row errors without importing half a row.
  - Rotating the code invalidates the old one.

### F-06 Notices and consent
- Versioned privacy notices per purpose, in the locales the compliance profile requires (e.g. English + Hindi for India):
  - `service`: required to use the product
  - `ai_improvement`: optional; lets de-identified educator decisions and content be used to retrain our own models
  - `communications`: optional; email and report sends
- Adults consent for themselves.
- For minors, a parent or guardian consents (see `docs/compliance/privacy-core.md`, plus the regional module such as `dpdp.md`): the parent gets a link (by email, or shared on WhatsApp or SMS), signs in or signs up as an adult (phone OTP works), confirms the relationship, and grants or declines each purpose.
- The institute may instead record offline consent (signed admission form) with an uploaded scan as evidence. It is marked as such.
- Anyone can withdraw a consent from settings as easily as it was given.
- AC:
  - Each consent row stores subject, grantor, purpose, notice version, method, timestamp, and withdrawal timestamp.
  - Withdrawing `ai_improvement` excludes that person's future and past data from label exports used for retraining.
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
  - Uploads go to Convex storage; the server checks type and size before saving and deletes files that fail.
  - File links are only returned to people allowed to see the file (`docs/architecture/security.md`, Files).
  - Students see only content for their batches.

### F-11 Announcements
- Post to one or more batches. Optional email to students and parents (only those with `communications` consent).
- A "Share on WhatsApp" button opens `https://wa.me/?text=` with prefilled text (free, no API).
- AC:
  - Email sends run through the Resend component, which retries.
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
- AC: computed in indexed queries or scheduled jobs; a page loads in under 1 second for a 200-student batch with 50 tests (seeded benchmark).

### F-25 Question import
- CSV and a Markdown format (documented in-app) with LaTeX.
- AC: dry-run preview with per-row errors. Imported questions land as `draft`.

## Phase 3: Teacher tools (rules first)

The design for all of these is in `docs/architecture/ai-system.md` (ADR-0010). There is **no student-facing AI**. Everything here helps educators run classes, and Layer 1 (rules and queries) is the default.

### F-30 Doubt posting
- A student posts a doubt against a specific homework question, test question, session or topic (picked, not typed). The "what I tried" field is required. Text and/or a photo of their working.
- Before posting, the student sees existing open doubts on the same target and can tap **"Me too"** instead.
- AC:
  - A student can't post without a target and "what I tried".
  - "Me too" adds a supporter row, not a duplicate doubt.
  - There is a rate limit per student per day.
  - Photos have EXIF metadata stripped.

### F-31 Doubt inbox
- Educators see doubts **grouped** by target (then by topic), sorted by the priority score.
- Actions per group:
  - reply to all (text, photo, voice note up to 2 minutes)
  - cover in next class
  - meet in person
  - link a resource or past answer
  - resolve
- Students mark "Got it" or "Still confused"; still confused reopens the doubt with a one-on-one flag.
- AC:
  - A reply to a group reaches every supporter.
  - The priority score matches the formula and settings (unit-tested).
  - "Cover in next class" items appear in F-32.
  - Educators see only their batches' doubts.

### F-32 Next-class brief
- Before each session, the educator sees:
  - top doubt groups and "cover in next class" items
  - topics with falling accuracy
  - lowest-scoring homework questions
  - quiet strugglers
  
  Each item states its reason.
- AC: generated by indexed queries in under 500 ms for a 200-student batch (seeded benchmark). Thresholds are institute settings.

### F-33 Homework
- Assign bank questions with a due date to one or more batches. Optional educator-written **hint ladder** per question (hint 1 → hint 2 → full solution) that unlocks in order, only after an attempt is saved.
- Students submit answers (typed, numeric, MCQ) or a photo of their working.
- AC:
  - Late submissions are marked late.
  - Hints unlock in order and each unlock is recorded (the educator sees who needed hints).
  - Students can't see other students' submissions.

### F-34 Homework checking
- Objective answers are auto-graded by code.
- Typed short answers and photos go to a **column view** checking queue: one question, every student's answer, with quick marks and a comment.
- AC:
  - Checking a 60-student question takes about one screen and keyboard shortcuts.
  - Grades and comments are saved per answer.
  - Every educator decision is stored as a label (for future model retraining, subject to `ai_improvement` consent).

### F-35 Answer bank
- Past educator replies and solutions are suggested when handling a new doubt: the same question first, then search-index matches in the same topic.
- AC:
  - Suggestions come only from the same institute.
  - Each suggestion shows why it matched.
  - Reusing one takes a single tap and can be edited before sending.

### F-36 Student signals
- Per student:
  - topic mastery (recency-weighted accuracy)
  - at-risk flag with stated reasons
  - spaced-repetition revision list of weak topics, assigned as bank practice
  
  Per question: difficulty (% correct).
- AC:
  - Every flag shows its reason.
  - The rules are unit-tested with fixtures.
  - The revision schedule follows the configured intervals (1, 3, 7, 14 days by default).

### F-37 Parent reports
- Weekly per student, filled from a template: attendance, test scores and trend, homework completion, plus an optional educator note. Sent by email (with `communications` consent) or shared through a WhatsApp link to a read-only page with a 14-day token.
- AC:
  - No LLM involved.
  - Only batch-level aggregates of other students appear.
  - Report links expire.

### F-38 Optional: own-model suggestions (Layer 2)
- Institute setting, off by default. The reused classlyai short-answer grader shows "likely correct" on typed short answers at a score of 0.90 or more, and the reranker orders answer-bank suggestions.
- AC:
  - Never auto-grades or removes credit.
  - Runs on CPU with no external call.
  - Accept and reject decisions are logged as labels.
  - When disabled, nothing loads.

### F-39 Optional: LLM drafting for educators (Layer 3)
- Institute setting, off by default, owner-enabled, with a monthly hard cap. Drafts a solution or hint ladder while an educator writes a question, or tidies the wording of a parent note. The educator always edits and publishes.
- AC:
  - Only educator, admin and owner roles can trigger it, never students.
  - No Gemini (ADR-0004).
  - Personal data is scrubbed before sending.
  - Every call is logged with its cost.
  - At the cap, it disables itself and emails the owner.
  - With it off, every other feature works.
