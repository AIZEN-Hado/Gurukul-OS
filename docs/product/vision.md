# Vision

## One line

The operating system for independent educators: run the whole institute in one place, and turn every doubt, homework and test into clear signals that make teaching easier.

## Problem

- **Institutes run on duct tape.** Small and mid-size coaching institutes (JEE, NEET, boards, competitive exams) juggle WhatsApp groups, Excel, Google Forms, paper attendance registers and separate test apps. Fees are tracked by hand. Nobody sees topic-level weaknesses until results arrive.
- **Existing platforms fit badly.**
  - Course platforms (Teachable, Thinkific, Graphy-style) are built to sell recorded courses, and several have dropped free plans or raised fees.
  - Big edtech products compete with institutes rather than serving them.
  - Institute ERPs exist, but most are admin software with little help on teaching itself.
- **Doubts and homework drown teachers.** Sixty students send the same doubt on WhatsApp at 11 pm. Homework is checked page by page. Nobody sees which topic the whole batch is stuck on until test results arrive.
- **Student-facing AI isn't the answer.** Every student already has free ChatGPT or Gemini. A built-in "Ask AI" adds nothing and invites copying. Unrestricted AI help can even lower unaided performance (Bastani et al., PNAS). **The gap is on the teacher's side:** turning class activity into clear next actions.

## Who it is for

1. **Primary buyer and user: the institute owner or lead educator.** Runs 2 to 50 batches and wants less admin, better results and happier parents.
2. **Educators.** Want ready questions, faster doubt answering and visibility into weak topics.
3. **Students** (often 15 to 18). Want clear schedules, notes, tests, results and fast doubt answers.
4. **Parents.** Want attendance, results and fee status without chasing the institute.

The first customer is the owner's former JEE coaching institute in India: a free pilot in exchange for usage and feedback.

## Wedge

Start with the boring, daily jobs every institute already does: batches, timetable, attendance, content, homework, tests and fees. Make them faster than WhatsApp and Excel on a phone. Then add teacher tools built on plain rules and SQL:
- a **doubt inbox** that groups duplicates and sorts by how many students are stuck
- an **answer bank** that reuses past replies
- **column-view homework checking**
- a **next-class brief** (what to re-teach, who is quietly struggling)
- template-based **parent reports**

Our own small models and an optional LLM are add-ons, off by default (ADR-0010).

## Moat (in order of strength)

1. **The institute's own knowledge base.** Every educator reply, hint ladder, solution and grading decision is stored and reused. After a few batches, most doubts are already answered, and that answer bank belongs to the institute and lives in GurukulOS. Grading decisions also become labels to retrain our own models later, with consent.
2. **Workflow lock-in.** Rosters, history, question banks, results and fee records live here. Switching costs grow every week of use.
3. **Cost structure.** A sub-$30 base and near-zero AI running cost (rules and SQL, not per-call AI) mean an institute can be served profitably at Indian price points.
4. **Published outcomes.** Aggregated, consented before-and-after results per institute become the sales story.

AI features alone are **not** a moat. Anyone can call the same models.

## Principles

1. **Help the teacher, not the student.** No student-facing AI. Signals and one-tap actions for educators.
2. **Phone first.** Most educators and students in India live on Android phones, so build a PWA, not native apps.
3. **Cheap to run.** Free tiers first; every paid service needs a reason.
4. **Privacy by design.** Minors' data, purpose-wise consent, no trackers. A universal core plus regional modules such as India's DPDP.
5. **Works worldwide, India first.** Currency, timezone, locale and exam syllabus are institute settings, never hard-coded.

## Non-goals (v1)

- Hosting video (link YouTube unlisted or Drive instead; video hosting is expensive)
- Live video classes (link Zoom, Meet or Jitsi)
- Native mobile apps
- A marketplace selling courses to the public
- Any student-facing AI chat or solver
- Automatic model retraining
- Ads of any kind

## Success metrics for the pilot (first 90 days)

- Weekly active educators / total educators ≥ 70%
- Attendance marked in-app for ≥ 80% of sessions
- At least 1 test per batch per week run in-app
- Median doubt resolution time falls month over month; answer-bank reuse rate rises
- Educator-reported time saved ≥ 2 hours a week (survey)
- Zero cross-tenant data incidents
