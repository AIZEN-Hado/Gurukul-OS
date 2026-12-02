# Tech stack

The stack is the owner's `sveltekit-convex-auth-template` (ADR-0012). Exact versions are pinned in `package.json` and `pnpm-lock.yaml`; `context/STATE.md` lists the main ones. Upgrading a major version needs an ADR only if it changes how code is written.

| Layer | Choice | Why |
| --- | --- | --- |
| Language | TypeScript (strict) everywhere except `ml/` | One language for pages and backend |
| Package manager | pnpm (version pinned in `package.json`), one app, no monorepo | The template's setup; nothing to orchestrate |
| Runtime | Node.js 24 (CI and local) | LTS |
| Web | SvelteKit 3 + Svelte 5 (runes) | The owner's stack; SSR for the first paint, then live Convex queries |
| UI | Tailwind CSS 4 + Bits UI, the template palette (`src/themes/palette.css`) and kit (`src/lib/ui`) | Accessible primitives, no heavy UI kit, one place for colours |
| Icons | `@lucide/svelte` | Already in the template |
| Toasts | `svelte-sonner` | Already in the template |
| Math | KaTeX | Fast LaTeX rendering for JEE content (added in T-016) |
| PWA | SvelteKit service worker (`src/service-worker.ts`) + a web manifest in `static/` | Installable on Android (ADR-0008); offline cache later |
| i18n | A plain typed dictionary in `src/lib/i18n/` (English, Hindi falling back to English) | No library needed yet; an i18n library would need an ADR |
| Backend | Convex: queries, mutations, actions, HTTP actions in `src/convex/` | Database, functions, realtime and storage in one service; no API server to host |
| Validation | Convex validators (`v`) on the schema and every function's `args` | One definition gives validation and types |
| Database | Convex database, `src/convex/schema.ts` | Typed, transactional, live queries |
| Auth | Better Auth inside Convex (`@convex-dev/better-auth`, `better-auth`) | Template default: phone OTP for `+91` mobiles and email + password with verification; Google and others behind flags in `src/convex/auth.constants.ts` |
| Phone OTP delivery | textbee (SMS from an Android phone) → WhatsApp → Fast2SMS with DLT, with fallback; `console` in dev | Indian SMS rules; see `docs/dev/06-phone-otp.md` |
| Email | Resend through `@convex-dev/resend` | Verification, invites, reports |
| Jobs | Convex scheduler (`ctx.scheduler.runAfter`) and crons (`src/convex/crons.ts`) | No separate queue service |
| Files | Convex file storage | Upload URLs, served URLs, no separate bucket |
| Text search | Convex search indexes | Doubt and answer-bank matching (Layer 1) |
| Rate limits | `@convex-dev/rate-limiter` | Already used for OTP and email |
| Schema migrations | `@convex-dev/migrations` (`src/convex/migrations.ts`) | Widen, migrate, narrow on a live deployment |
| Smart features | **Layer 1:** rules, indexed queries, search indexes, simple algorithms (priority scores, spaced repetition) | $0, explainable, no training needed (ADR-0010) |
| Own models (optional) | **Layer 2:** classlyai grader and reranker as ONNX on CPU | Hosting decided at T-310 (Convex Node action or a small service) |
| LLM (optional, off) | **Layer 3:** Anthropic (`claude-haiku-5-5`) or OpenAI from a Convex action, educator-only drafting | **Gemini: banned** (ADR-0004) |
| Logging | Convex function logs (`npx convex logs`, dashboard) | Never log personal data or secrets |
| Testing | Vitest + `convex-test` (backend), Playwright (pages, against dev) | See `docs/implementation/testing.md` |
| CI | GitHub Actions (`.github/workflows/ci.yml`) | Free for public repos |
| Hosting | Vercel (`adapter-vercel`, region `bom1` Mumbai) + Convex cloud | Deploys together from `main`; see `docs/implementation/deployment.md` |
| ML training (Phase 4) | Python, PyTorch, sentence-transformers; Runpod GPU on demand; ONNX export | Small task models; owner has Runpod |

## AI cost

- Layers 1 and 2 cost nothing per use.
- Layer 3 is off by default. If an institute enables it, Claude Haiku 5.5 costs a fraction of a cent per draft (check current prices before relying on this), capped per institute.

## Monthly budget (pre-revenue)

Prices change; check them before relying on this table.

| Item | Cost |
| --- | --- |
| Convex free plan (development and the pilot while it fits the free limits) | $0 |
| Vercel Hobby (development and staging; **non-commercial use only**) | $0 |
| Resend free tier | $0 |
| textbee (an Android phone you already own sends the SMS) | $0 plus the SIM's SMS plan |
| Domain | About $1 |
| LLM API (optional, off by default) | $0 |
| GitHub Actions (public repo) | $0 |
| **Total** | **About $1 to $5** |

Once institutes pay, the likely upgrades are Vercel Pro (the free plan's terms don't allow commercial use) and, when usage outgrows the free limits, Convex's paid plan. Together they may go over the $30 target, so Q-14 asks the owner to confirm the budget before the paid pilot.
