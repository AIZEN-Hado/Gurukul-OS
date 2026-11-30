<div align="center">

# 🪔 GurukulOS

### The operating system for independent educators

**Run your whole institute from one phone. Let AI do the drafting. Stay the teacher.**

<br/>

![Status](https://img.shields.io/badge/status-planning%20complete-f59e0b?style=for-the-badge)
![Phase](https://img.shields.io/badge/next-phase%200%20·%20foundations-6366f1?style=for-the-badge)
![Budget](https://img.shields.io/badge/runs%20on-under%20%2430%2Fmonth-10b981?style=for-the-badge)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Hono](https://img.shields.io/badge/Hono-E36002?style=flat-square&logo=hono&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=flat-square&logo=supabase&logoColor=white)
![Postgres](https://img.shields.io/badge/Postgres-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-F38020?style=flat-square&logo=cloudflare&logoColor=white)
![Claude](https://img.shields.io/badge/AI-Claude-D97757?style=flat-square&logo=anthropic&logoColor=white)
![DPDP](https://img.shields.io/badge/privacy-DPDP%20by%20design-0ea5e9?style=flat-square)

[**What it does**](#-what-it-does) · [**How AI works here**](#-ai-that-knows-its-place) · [**Architecture**](#-architecture) · [**Roadmap**](#-roadmap) · [**Build with agents**](#-built-by-agents-remembered-by-the-repo)

</div>

---

## 🎯 The problem

> A coaching institute today runs on **WhatsApp groups, Excel sheets, paper registers and a separate test app**, glued together by an exhausted owner at 11 pm.

- 📋 Attendance lives in a notebook. Fees live in someone's head.
- 📉 Weak topics surface only when results arrive, which is too late.
- 🎥 Course platforms are built to *sell videos*, not to *run live batches*, and they keep raising their cut.
- 🤖 Unrestricted AI tutors can raise practice scores **while lowering what students can do alone** (Bastani et al., PNAS).

**GurukulOS fixes the daily grind first, then adds AI exactly where teachers lose time, with the teacher always holding the pen.**

---

## ✨ What it does

<table>
<tr>
<td width="50%" valign="top">

### 🏫 Run the institute
- Batches, educators, roles
- Student enrolment by invite link
- Timetable and sessions
- **20-second attendance** on a phone
- Notes, PDFs and links per batch
- Announcements + one-tap WhatsApp share

</td>
<td width="50%" valign="top">

### 📝 Test like JEE
- MCQ, multi-correct, integer, numeric, short answer
- LaTeX maths that renders beautifully
- JEE Main and JEE Advanced marking presets
- Timer, palette, autosave, **resume after disconnect**
- Rank, percentile, topic-wise accuracy

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🤖 AI, reviewed
- Question + solution drafts
- **Independent solver check** flags wrong answers
- Doubt-reply drafts from a photo of the problem
- Short-answer grading suggestions
- Feedback and weekly parent reports

</td>
<td width="50%" valign="top">

### 💰 Fees and 🔐 trust
- Fee plans, instalments, dues, receipts
- UPI QR straight to the institute (we never touch the money)
- Purpose-wise consent, **parent consent for minors**
- Data export, erasure, audit log
- Zero trackers. Zero ads. Ever.

</td>
</tr>
</table>

---

## 🧠 AI that knows its place

Every model output is a **draft**. Nothing reaches a student until an educator says yes.

```mermaid
flowchart LR
    A["👩‍🏫 Educator asks:<br/>10 integer questions on<br/>Moment of Inertia"] --> B["🤖 Claude drafts<br/>questions + solutions"]
    B --> C{"🔍 Independent<br/>solver check"}
    C -- agrees --> D["📥 Review queue"]
    C -- disagrees --> E["🚩 Flagged first"] --> D
    D -- approve / edit --> F["✅ Question bank"]
    D -- reject + reason --> G["🗑️ Discarded"]
    F --> H["📚 Corrections memory"]
    G --> H
    H -. "best examples feed<br/>the next draft" .-> B
```

| Principle | What it means in practice |
| :-- | :-- |
| 🧑‍🏫 **Educator in the loop** | AI drafts; humans publish. Always. |
| 🔁 **Learns from your corrections** | Approved and edited drafts become examples for the next prompt, starting on day one. |
| 🛡️ **Built for minors** | Child-safety prompt, moderation, AI disclosure labels, no direct student chatbot. |
| 🕵️ **Minimum data out** | Names, emails and phones are scrubbed before any prompt leaves the server. |
| 💸 **Absurdly cheap** | About **$0.0003 per draft** on Claude Haiku 5.5, with hard monthly budget caps. |
| 🚫 **No auto-retraining** | Models are trained offline, beat a frozen test set, and are promoted by a human. |

---

## 🏰 Why this wins: the moat

```
   Educator corrections  ──►  labelled teaching data no one else has
            +
   Daily workflow lock-in ──►  rosters, history, question banks, fees
            +
   Tiny cost base         ──►  profitable at Indian price points
            +
   Published outcomes     ──►  proof that sells the next institute
```

AI features alone aren't a moat; anyone can call the same model. **What the educators teach the system is.**

---

## 🏗 Architecture

```mermaid
flowchart LR
  subgraph Phone["📱 PWA"]
    WEB["React + Vite"]
  end
  subgraph CF["☁️ Cloudflare"]
    PAGES["Pages"]
    R2[("R2 files")]
  end
  subgraph Render["⚙️ Render · Singapore"]
    API["Hono API"]
    JOBS["pg-boss worker"]
  end
  subgraph SB["🗄️ Supabase · Mumbai"]
    AUTH["Auth"]
    PG[("Postgres")]
  end
  WEB --> PAGES
  WEB --> AUTH
  WEB -- "REST + JWT" --> API
  WEB -- presigned --> R2
  API --> PG
  JOBS --> PG
  JOBS --> CLAUDE["🤖 Claude"]
  JOBS --> MAIL["✉️ Resend"]
```

<details>
<summary><b>📦 Monorepo layout</b></summary>

```
apps/web          React PWA: phone-first, installable
apps/api          Hono API + background worker
packages/shared   zod schemas shared by web and API
packages/db       Drizzle schema, SQL migrations, seed (JEE syllabus)
packages/ai       Claude adapter, prompts, scrubber, budget guard, evals
ml/               offline training (Phase 4)
```
</details>

<details>
<summary><b>💵 What it costs to run</b></summary>

| Item | Monthly |
| :-- | --: |
| Supabase (free) | $0 |
| Render (free → starter) | $0 → $7 |
| Cloudflare Pages + R2 | $0 |
| Resend email | $0 |
| Domain | ~$1 |
| Claude API (hard cap) | $5 |
| **Total** | **≈ $6 – $13** |

Full breakdown: [`docs/architecture/tech-stack.md`](docs/architecture/tech-stack.md)
</details>

---

## 🗺 Roadmap

| | Phase | Delivers | Status |
| :-: | :-- | :-- | :-: |
| 🧱 | **0 · Foundations** | Monorepo, CI, auth, multi-tenancy, deploy, backups | ⏳ next |
| 🏫 | **1 · Run an institute** | Batches, enrolment, consent, timetable, attendance, content, fees | ○ |
| 📝 | **2 · Assessments** | Question bank, JEE tests, grading, analytics | ○ |
| 🤖 | **3 · AI inside structure** | Review queue, question generation, doubt desk, reports | ○ |
| 🔁 | **4 · Learning loop** | Corrections dataset, small task models, shadow mode | ○ |
| 🚀 | **5 · Scale and launch** | Self-serve, billing, Hindi, offline, DPDP readiness | ○ |

Live progress: [`context/STATE.md`](context/STATE.md) · Full plan: [`docs/implementation/roadmap.md`](docs/implementation/roadmap.md)

---

## 🤝 Built by agents, remembered by the repo

GurukulOS is built by AI coding agents (Claude Code, Codex, Cursor and others) that hand work to each other through the repository itself. Switch models, tools or laptops, and the next agent picks up exactly where the last one stopped.

```
AGENTS.md              the rulebook every agent reads first
context/STATE.md       where the project is right now
context/HANDOFF.md     the exact next step
context/TASKS.md       the phased backlog with acceptance criteria
context/LOG.md         one line per session, forever
```

**Start an agent:** paste [`docs/prompts/start.md`](docs/prompts/start.md). **Resume one:** [`docs/prompts/resume.md`](docs/prompts/resume.md).

---

## 📚 Documentation

| | |
| :-- | :-- |
| 🎯 [Vision](docs/product/vision.md) | Who it's for, the wedge, the moat |
| ✅ [Features](docs/product/features.md) | Every feature with acceptance criteria |
| 🏗 [Architecture](docs/architecture/overview.md) | System, data model, API, security |
| 🤖 [AI system](docs/architecture/ai-system.md) | Review queue, safeguards, learning loop |
| 🔐 [DPDP compliance](docs/compliance/dpdp.md) | Consent, minors, rights, breach response |
| 🧭 [Decisions](docs/decisions/README.md) | Why we chose what we chose |
| 🔑 [Owner setup](docs/setup/owner-checklist.md) | Every account and API key, step by step |

---

<div align="center">

**गुरुकुल**: *a place where the teacher and the learner live and grow together.*

Built in India 🇮🇳, for educators everywhere.

<sub>License: not yet chosen. All rights reserved until one is added.</sub>

</div>
