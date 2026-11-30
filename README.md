# GurukulOS

An operating system for independent educators and coaching institutes. You run batches, schedules, attendance, content, tests and fees in one place. AI drafts questions, solutions, doubt replies and parent reports, and an educator reviews every draft before a student sees it.

**Status:** planning complete, build not started. See [`context/STATE.md`](context/STATE.md) for the live status.

## Why

- Coaching institutes run on WhatsApp groups, spreadsheets and paper registers.
- Course platforms charge percentage fees and are built for selling videos, not running live batches.
- Unrestricted AI tutors can raise practice scores while lowering later unaided performance.

GurukulOS keeps the educator in charge and uses AI to save the educator's time. Every correction the educator makes is captured, so the drafts get better for that institute.

## What it does (v1)

| Area | Features |
| --- | --- |
| Run the institute | Batches, educators, student enrolment by invite code, timetable, attendance, content library, announcements |
| Fees | Fee plans, dues, manual and UPI payment recording, receipts |
| Assessments | JEE-style question bank (MCQ, multi-correct, integer, numeric, short answer), timed tests, JEE marking schemes, topic-wise results |
| AI, reviewed | Question and solution drafts with an independent solver check, doubt-reply drafts, short-answer grading suggestions, feedback and parent reports |
| Privacy | Purpose-wise consent, parent consent for minors, data export and erasure, audit log (India DPDP Act) |

The full spec is in [`docs/product/features.md`](docs/product/features.md).

## Stack

TypeScript monorepo (pnpm):
- **Web:** React and Vite PWA
- **API:** Hono on Node 24
- **Database and auth:** Supabase (Postgres) with the Drizzle ORM
- **Files:** Cloudflare R2
- **AI:** Anthropic Claude through a provider abstraction
- **Email:** Resend
- **Hosting:** Render and Cloudflare Pages

The target is under $30 a month. Details: [`docs/architecture/tech-stack.md`](docs/architecture/tech-stack.md).

## For AI agents

Start with [`AGENTS.md`](AGENTS.md). The project memory lives in [`context/`](context/).

## For the owner

- What you need to set up (accounts and API keys): [`docs/setup/owner-checklist.md`](docs/setup/owner-checklist.md)
- Prompts to start or resume an agent: [`docs/prompts/`](docs/prompts/)

## License

Not yet chosen (see `context/OPEN_QUESTIONS.md`). Until a license is added, all rights are reserved.
