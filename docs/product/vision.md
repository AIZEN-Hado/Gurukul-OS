# Vision

## One line

The operating system for independent educators: run the institute in one place, and let AI do the drafting while the educator stays in charge.

## Problem

- **Institutes run on duct tape.** Small and mid-size coaching institutes (JEE, NEET, boards, competitive exams) juggle WhatsApp groups, Excel, Google Forms, paper attendance registers and separate test apps. Fees are tracked by hand. Nobody sees topic-level weaknesses until results arrive.
- **Existing platforms fit badly.**
  - Course platforms (Teachable, Thinkific, Graphy-style) are built to sell recorded courses, and several have dropped free plans or raised fees.
  - Big edtech products compete with institutes rather than serving them.
  - Institute ERPs exist, but most are admin software with little help on teaching itself.
- **AI is a double-edged sword in learning.** A PNAS field study (Bastani et al.) found unrestricted GPT-4 access raised practice performance by about 48% but lowered later unaided performance by about 17%; a guardrailed tutor largely removed the harm. Teacher-supervised AI tutoring in a Nigeria RCT produced large gains. **AI helps when it works inside a teacher's structure.**
- **Educators are short on time.** Teachers report hours a week saved by AI where it is used well, but trust is low and quality is uneven, especially for maths and physics problem solving.

## Who it is for

1. **Primary buyer and user: the institute owner or lead educator.** Runs 2 to 50 batches and wants less admin, better results and happier parents.
2. **Educators.** Want ready questions, faster doubt answering and visibility into weak topics.
3. **Students** (often 15 to 18). Want clear schedules, notes, tests, results and fast doubt answers.
4. **Parents.** Want attendance, results and fee status without chasing the institute.

The first customer is the owner's former JEE coaching institute in India: a free pilot in exchange for usage and feedback.

## Wedge

Start with the boring, daily jobs every institute already does: batches, timetable, attendance, content, tests and fees. Make them faster than WhatsApp and Excel on a phone. Then add AI exactly where educators lose time: writing questions and solutions, answering doubts, grading short answers, and writing feedback and parent reports. Every AI output passes through a review queue.

## Moat (in order of strength)

1. **Educator correction data.** Every approve, edit or reject on an AI draft is a labelled example of what good teaching content looks like for this exam, topic and institute. Few-shot retrieval uses it immediately; later it trains small task models. This compounds per institute and across institutes, with consent.
2. **Workflow lock-in.** Rosters, history, question banks, results and fee records live here. Switching costs grow every week of use.
3. **Cost structure.** A sub-$30 base and roughly $0.0003 AI drafts (Claude Haiku 5.5) mean an institute can be served profitably at Indian price points.
4. **Published outcomes.** Aggregated, consented before-and-after results per institute become the sales story.

AI features alone are **not** a moat. Anyone can call the same models.

## Principles

1. **Educator in the loop.** AI drafts; humans publish.
2. **Phone first.** Most educators and students in India live on Android phones, so build a PWA, not native apps.
3. **Cheap to run.** Free tiers first; every paid service needs a reason.
4. **Privacy by design.** Minors' data, DPDP, purpose-wise consent, no trackers.
5. **Works worldwide, India first.** Currency, timezone, locale and exam syllabus are institute settings, never hard-coded.

## Non-goals (v1)

- Hosting video (link YouTube unlisted or Drive instead; video hosting is expensive)
- Live video classes (link Zoom, Meet or Jitsi)
- Native mobile apps
- A marketplace selling courses to the public
- A student-facing open chatbot
- Automatic model retraining
- Ads of any kind

## Success metrics for the pilot (first 90 days)

- Weekly active educators / total educators ≥ 70%
- Attendance marked in-app for ≥ 80% of sessions
- At least 1 test per batch per week run in-app
- AI draft approval rate (approved + edited) ≥ 60%, with median edit distance falling month over month
- Educator-reported time saved ≥ 2 hours a week (survey)
- Zero cross-tenant data incidents
