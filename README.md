<div align="center">

# 🪔 GurukulOS

### The operating system for independent educators

**Run your whole institute from one phone. Turn every doubt, homework and test into your next move.**

<br/>

![Status](https://img.shields.io/badge/status-template%20in%20place-f59e0b?style=for-the-badge)
![Phase](https://img.shields.io/badge/now-phase%200%20·%20foundations-6366f1?style=for-the-badge)
![Budget](https://img.shields.io/badge/runs%20on-under%20%2430%2Fmonth-10b981?style=for-the-badge)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![SvelteKit](https://img.shields.io/badge/SvelteKit-FF3E00?style=flat-square&logo=svelte&logoColor=white)
![Convex](https://img.shields.io/badge/Convex-EE342F?style=flat-square&logoColor=white)
![Better Auth](https://img.shields.io/badge/Better%20Auth-000000?style=flat-square&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Rules first](https://img.shields.io/badge/intelligence-rules%20first-8b5cf6?style=flat-square)
![Privacy](https://img.shields.io/badge/privacy-global%20core%20%2B%20DPDP-0ea5e9?style=flat-square)

[**What it does**](#-what-it-does) · [**Teacher tools**](#-built-for-teachers-not-chatbots) · [**Architecture**](#-architecture) · [**Roadmap**](#-roadmap) · [**Build with agents**](#-built-by-agents-remembered-by-the-repo)

</div>

---

## 🎯 The problem

> A coaching institute today runs on **WhatsApp groups, Excel sheets, paper registers and a separate test app**, glued together by an exhausted owner at 11 pm.

- 📋 Attendance lives in a notebook. Fees live in someone's head.
- 📉 Weak topics surface only when results arrive, which is too late.
- 🎥 Course platforms are built to *sell videos*, not to *run live batches*, and they keep raising their cut.
- 💬 Sixty students send the same doubt at 11 pm, and homework is checked page by page.
- 🤖 Every student already has free ChatGPT, so another "Ask AI" box helps no one, and it invites copying.

**GurukulOS fixes the daily grind, then turns class activity into clear next actions for the teacher.**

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

### 🧑‍🏫 Teacher tools
- **Doubt inbox:** duplicates grouped, sorted by how many are stuck
- One reply (text, photo, voice) reaches the whole group
- **Answer bank** reuses past replies
- Homework with hint ladders + **column-view checking**
- **Next-class brief:** what to re-teach, who's quietly struggling

</td>
<td width="50%" valign="top">

### 💰 Fees and 🔐 trust
- Fee plans, instalments, dues, receipts
- UPI QR straight to the institute (we never touch the money)
- Purpose-wise consent, **guardian consent for minors**, any country
- Data export, erasure, audit log
- Zero trackers. Zero ads. Ever.

</td>
</tr>
</table>

---

## 🧑‍🏫 Built for teachers, not chatbots

No "Ask AI" for students. A doubt is a **signal for the teacher**, not a prompt for a bot.

```mermaid
flowchart LR
    S["🎒 Student stuck on<br/>Homework Q7"] --> M{"Already asked?"}
    M -- yes --> T["👍 Me too"]
    M -- no --> N["📝 New doubt +<br/>what I tried"]
    T --> I["📥 Educator inbox<br/>Q7 · 14 students"]
    N --> I
    I --> R["✍️ One reply<br/>to all 14"]
    I --> C["🏫 Cover in<br/>next class"]
    I --> P["🧑‍🏫 Meet<br/>in person"]
    R --> B["📚 Answer bank<br/>reused next time"]
    C --> BR["📋 Next-class brief"]
```

| Layer | What powers it | Cost | Default |
| :-- | :-- | :-- | :-: |
| **1 · Rules and queries** | Grouping, Convex text search, priority scores, mastery, spaced repetition | $0 | ✅ on |
| **2 · Our own models** | Reused short-answer grader and reranker, on CPU | $0 | optional |
| **3 · LLM API** | Educator-only drafting, hard monthly cap | pay per use | ⛔ off |

Every suggestion says **why**: *"14 students on Q7"*, *"accuracy fell 68% → 41%"*, *"same as a doubt answered on 3 Dec"*.

---

## 🏰 Why this wins: the moat

```
   Institute answer bank  ──►  every reply, hint and solution, reused forever
            +
   Daily workflow lock-in ──►  rosters, history, question banks, fees
            +
   Tiny cost base         ──►  profitable at Indian price points
            +
   Published outcomes     ──►  proof that sells the next institute
```

AI features aren't a moat; anyone can call the same model. **The institute's own accumulated teaching is.**

---

## 🏗 Architecture

Built on the owner's **SvelteKit + Convex + Better Auth** template ([ADR-0012](docs/decisions/0012-sveltekit-convex-better-auth-stack.md)).

```mermaid
flowchart LR
  subgraph Phone["📱 PWA"]
    WEB["SvelteKit · Svelte 5"]
  end
  subgraph Vercel["▲ Vercel · Mumbai"]
    SK["SSR + auth proxy"]
  end
  subgraph Convex["🟠 Convex"]
    AUTH["Better Auth<br/>phone OTP · email"]
    FN["Functions<br/>queries · mutations · crons"]
    DB[("Database")]
    FILES[("Files")]
  end
  WEB --> SK
  SK --> AUTH
  WEB -- "live queries" --> FN
  FN --> DB
  FN --> FILES
  AUTH --> SMS["📲 textbee / Fast2SMS"]
  FN --> MAIL["✉️ Resend"]
  FN -.-> LLM["🤖 Optional LLM (off)"]
```

<details>
<summary><b>📦 Repo layout</b></summary>

```
src/convex        backend: schema, functions per feature, model/ for rules
src/routes        pages (sign-in, account and admin come from the template)
src/lib           UI kit (Bits UI + our palette) and feature components
tests/e2e         Playwright flows against the dev deployment
docs/             product, architecture, compliance, decisions; docs/dev = template docs
context/          the agents' shared memory
ml/               offline retraining (Phase 4)
```
</details>

<details>
<summary><b>💵 What it costs to run</b></summary>

| Item | Monthly |
| :-- | --: |
| Convex (free plan) | $0 |
| Vercel (Hobby while non-commercial) | $0 |
| Resend email | $0 |
| textbee SMS (your own Android phone) | SIM plan |
| Domain | ~$1 |
| LLM API (optional, off) | $0 |
| **Total** | **≈ $1 – $5** |

A paid pilot likely needs Vercel Pro and, later, Convex's paid plan. Full breakdown: [`docs/architecture/tech-stack.md`](docs/architecture/tech-stack.md)
</details>

---

## 🗺 Roadmap

| | Phase | Delivers | Status |
| :-: | :-- | :-- | :-: |
| 🧱 | **0 · Foundations** | Template in, auth, profile, multi-tenancy, deploy, backups | ⏳ in progress |
| 🏫 | **1 · Run an institute** | Batches, enrolment, consent, timetable, attendance, content, fees | ○ |
| 📝 | **2 · Assessments** | Question bank, JEE tests, grading, analytics | ○ |
| 🧑‍🏫 | **3 · Teacher tools** | Doubt inbox, answer bank, homework checking, signals, next-class brief | ○ |
| 📈 | **4 · Measure, then decide** | Tune rules with data, retrain own models only where needed | ○ |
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
| 🧠 [Teacher tools design](docs/architecture/ai-system.md) | Rules first; optional models |
| 🔐 [Privacy core](docs/compliance/privacy-core.md) | Consent, minors, rights, breach response (all countries) |
| 🇮🇳 [India module](docs/compliance/dpdp.md) | Extra DPDP steps for Indian institutes |
| 🧭 [Decisions](docs/decisions/README.md) | Why we chose what we chose |
| 🔑 [Owner setup](docs/setup/owner-checklist.md) | Every account and API key, step by step |

---

<div align="center">

**गुरुकुल**: *a place where the teacher and the learner live and grow together.*

Built in India 🇮🇳 for educators everywhere 🌍

<sub>License: not yet chosen. All rights reserved until one is added.</sub>

</div>
