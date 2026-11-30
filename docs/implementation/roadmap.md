# Roadmap

Each phase has a goal, scope, an exit test, and the owner actions it needs. Detailed tasks are in `context/TASKS.md`. Dates are targets for a solo founder using AI agents part-time. Adjust them in STATE, not here.

| Phase | Goal | Target | Exit test |
| --- | --- | --- | --- |
| 0 Foundations | A deployable, tested skeleton with auth and tenancy | Weeks 1–2 | CI green; `/health` and login work in production; cross-tenant tests pass |
| 1 Run an institute | The pilot institute runs batches, timetable, attendance, content, announcements and fees in-app | Weeks 3–6 | One real batch uses attendance and fees for 2 weeks; consent captured for every student |
| 2 Assessments | Weekly tests in-app with JEE marking and topic analytics | Weeks 7–9 | Every pilot batch runs at least one in-app test a week; grading verified against manual marking for 3 tests |
| 3 AI inside structure | Educators save time with reviewed AI drafts | Weeks 10–14 | Approval rate (approved + edited) ≥ 60%; doubts answered faster than before; zero unreviewed AI output reached students |
| 4 Learning loop | Corrections improve output measurably | Months 4–6 | Few-shot raises approval rate vs baseline; first small model beats baseline on held-out data |
| 5 Scale and launch | 3 to 5 institutes, paid plan, DPDP-ready | Before 2027-05-13 | DPDP readiness review passed; second institute onboarded without the founder's hands-on help |

## Phase 0: Foundations
- **Scope:** T-001 to T-010.
- **Owner needs:** Q-1 (Supabase), Q-3 (Render, Cloudflare), Q-4 (R2). T-001 to T-008 don't need them.
- **Out of scope:** any product feature beyond login.

## Phase 1: Run an institute
- **Scope:** T-101 to T-112.
- **Order:** onboarding → members → batches → enrolment → consent → (syllabus in parallel) → schedule → attendance → content → announcements → fees → data rights.
- **Owner needs:** Q-6 (domain, email), Q-8 (lawyer, started), Q-10 (institute agreement) before real students join.
- **Cut if late:** CSV import (enrol by link only), announcement emails (WhatsApp share link only).

## Phase 2: Assessments
- **Scope:** T-201 to T-206.
- **Risk:** test-taking reliability. Build autosave and resume first, then the timer, and load-test 100 simultaneous submitters on the free tier.
- **Cut if late:** analytics depth (keep topic accuracy), Markdown import.

## Phase 3: AI inside structure
- **Scope:** T-301 to T-311.
- **Order:** core and fake provider → review queue → question generation with solver check → doubt desk → grading assist → feedback → reports → few-shot → usage dashboard → evals (from the start, filled as tasks land).
- **Owner needs:** Q-5 (Anthropic key and spend limit).
- **Cut if late:** parent reports, feedback drafts.

## Phase 4: Learning loop
- Measure first: approval rate and edit distance per prompt version and per institute.
- Few-shot memory comes first (cheap, immediate). Train small models only when there are at least about 1,000 eligible, educator-labelled examples for a task.
- **Owner needs:** Runpod balance check before any GPU job.

## Phase 5: Scale and launch
- Self-serve onboarding, institute billing, online fees through the institute's own Razorpay, Hindi, offline PWA, security and DPDP review, public legal pages.
- Upgrade Supabase to Pro and Render to a paid plan once paying institutes exist.

## What we deliberately do not build (until proven needed)
- Video hosting, live classes, native apps, open student chatbot, marketplace, WhatsApp Business API, SMS OTP.
