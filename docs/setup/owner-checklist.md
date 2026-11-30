# Owner checklist: everything you (the human) must set up

Agents can build Phase 0 tasks T-001 to T-008 without any of this. You need these items before deploying (T-009) and before real students join. Do them in this order.

**Golden rules**
- Never paste a key into a chat with an agent, a GitHub issue, or any file in this repo. **This repo is public.**
- Keys go in exactly three places:
  1. your laptop's `.env` file (git-ignored)
  2. the Render / Cloudflare dashboards
  3. GitHub → Settings → Secrets
- Turn on two-factor authentication for every account below. DPDP requires access controls, and these accounts hold children's data.
- Use one password manager entry per service.

When an item is done, tell any agent "Q-n is done", and it will update `context/OPEN_QUESTIONS.md`.

---

## Step 0: Your laptop (about 20 minutes)

Install:
1. **Git**
2. **Node.js 24 LTS:** use `nvm` or `fnm`, then `nvm install 24`.
3. **pnpm:** `corepack enable`, then `corepack prepare pnpm@latest --activate`.
4. **Docker Desktop:** optional, for running Supabase locally.
5. **Supabase CLI:** optional, `npm i -g supabase` or see supabase.com/docs/guides/local-development.
6. **age:** for backup encryption keys. On Windows, `winget install FiloSottile.age`; on Mac, `brew install age`.
7. Your agent: Claude Code and/or Codex CLI.

Then:
```
git clone https://github.com/AIZEN-Hado/Gurukul-OS.git
cd Gurukul-OS
cp .env.example .env      # fill values as you complete the steps below
```

## Step 1: Supabase (Q-1, about 15 minutes, free)

1. supabase.com → New project **`gurukul-dev`**. Region: **South Asia (Mumbai)**. Generate a strong DB password and save it in your password manager.
2. Repeat for **`gurukul-prod`**.
3. For each project, copy these values:

| Where in Supabase | `.env` variable |
| --- | --- |
| Project Settings → API → Project URL | `SUPABASE_URL` and `VITE_SUPABASE_URL` |
| Project Settings → API Keys → **Publishable** key (older projects: `anon`) | `SUPABASE_PUBLISHABLE_KEY` and `VITE_SUPABASE_PUBLISHABLE_KEY` |
| Project Settings → API Keys → **Secret** key (older: `service_role`). **Server only, never in the web app** | `SUPABASE_SECRET_KEY` |
| Connect → **Transaction pooler** string (port 6543), with your DB password filled in | `DATABASE_URL` |
| Connect → **Session pooler** string (port 5432). Use this rather than "Direct" because GitHub Actions and many networks are IPv4-only | `DIRECT_DATABASE_URL` |

4. Auth → URL Configuration:
   - Site URL `http://localhost:5173` for dev; your production app URL for prod.
   - Add the same values to the redirect allow-list.
5. Auth → Providers → Email: enable email OTP (magic link / one-time code).
6. Put the **dev** values in your laptop `.env`. The **prod** values go into Render in Step 4.

## Step 2: Google login (Q-2, optional, about 15 minutes, free)

1. console.cloud.google.com → create a project, then APIs & Services → OAuth consent screen (External).
2. Credentials → Create OAuth client ID → Web application. Authorized redirect URI: `https://<your-project>.supabase.co/auth/v1/callback` (one for each Supabase project).
3. Paste the Client ID and Secret into Supabase → Auth → Providers → Google. Nothing goes in `.env`.

## Step 3: LLM API (Q-5, OPTIONAL, skip for now)

GurukulOS doesn't need an LLM to work (ADR-0010). Do this only if you later turn on optional educator drafting.

Your Claude.ai subscription does **not** include API usage. The API is billed separately.

1. platform.claude.com (Claude Console) → sign in → Billing → add $5 credit.
2. **Settings → Limits → set a monthly spend limit** (start with $5 to $10). This is the hard safety net.
3. API Keys → create a key named `gurukul-dev`. Later, create a separate `gurukul-prod` key.
4. Fill in `.env`:
   - `ANTHROPIC_API_KEY`
   - `AI_PROVIDER=anthropic` (leave it as `fake` until you want real calls)
5. Don't use Gemini for this product (ADR-0004).

## Step 4: Render (Q-3, about 10 minutes, free → about $7 a month)

1. render.com → sign up with GitHub → allow access to the `Gurukul-OS` repo.
2. Don't create the service yet. The agent doing T-009 will give you exact settings: a Web Service in the Singapore region, with build and start commands from `docs/implementation/deployment.md`.
3. When asked, add all server variables from `.env.example` (prod values) under Environment.

## Step 5: Cloudflare (Q-3, Q-4, about 20 minutes, free)

1. dash.cloudflare.com → sign up.
2. **R2:**
   1. Enable R2. It may ask for a card; the free tier covers 10 GB.
   2. Create buckets **`gurukul-files`** and **`gurukul-backups`**. Keep both private (no public access).
   3. R2 → Manage API tokens → Create token with Object Read & Write, scoped to those two buckets.
   4. Copy the values to `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY`.
   5. Bucket `gurukul-files` → Settings → CORS: allow `PUT` and `GET` from `http://localhost:5173` and your app domain.
3. **Pages:** connect GitHub later during T-009. The agent will give you the build settings.

## Step 6: Domain and email (Q-6, about $10 to $15 a year)

1. Buy a domain (e.g. at Cloudflare Registrar, at cost) such as `gurukulos.in` or `.com`. Check that the name is free as a trademark too.
2. resend.com → sign up → Domains → add your domain → add the DNS records it shows (in Cloudflare DNS) → wait for "Verified".
3. API Keys → create a key. Put it in `RESEND_API_KEY`, and set `EMAIL_FROM` to `GurukulOS <no-reply@yourdomain>`.

## Step 7: Secrets you generate yourself (about 5 minutes)

```
openssl rand -base64 32        # → ENCRYPTION_KEY (keep it safe; losing it loses encrypted institute secrets)
age-keygen -o gurukul-backup.key
# The "public key: age1..." line → BACKUP_AGE_PUBLIC_KEY
# Store gurukul-backup.key OFFLINE (password manager attachment or USB). It is the only way to read backups.
```

## Step 8: GitHub settings (about 10 minutes)

1. Repo → Settings → Code security: enable **Secret scanning** and **Push protection**.
2. Repo → Settings → Secrets and variables → Actions → add:
   - `DIRECT_DATABASE_URL` (prod)
   - `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
   - `BACKUP_AGE_PUBLIC_KEY`
3. After CI exists (T-002): Settings → Branches → protect `main` (require a PR and passing checks).
4. Decide on public vs private, and a license (Q-11).

## Step 9: Optional services

- **Sentry** (free): create a project, copy the DSN to `SENTRY_DSN` (API) and `VITE_SENTRY_DSN` (web).
- **Runpod** (Phase 4 only): check your balance before any training job.
- **Razorpay** (Phase 5 only): needs business KYC (Q-7). Test keys can be made earlier at dashboard.razorpay.com.

## Step 10: Non-technical, before real students join

- [ ] **Q-10** Written pilot agreement with your coaching institute (free pilot; the institute is fiduciary and GurukulOS is processor; optional training opt-in; data deletion at the end; contact person).
- [ ] **Q-8** Lawyer review: privacy notice (English and Hindi), terms, DPA, parent-consent method, training consent. Name a grievance contact (email address).
- [ ] **Q-7** Talk to a CA about a legal entity (needed for Razorpay live and for invoices).
- [ ] Tell the institute's students and parents what AI is used for, and that teachers review everything.

## Quick reference: where each variable lives

| Variable | Laptop `.env` | Render | Cloudflare Pages | GitHub Actions |
| --- | --- | --- | --- | --- |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `DATABASE_URL` | dev | prod | no | no |
| `DIRECT_DATABASE_URL` | dev | prod | no | prod |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_URL` | dev | no | prod | no |
| `ANTHROPIC_API_KEY` (optional) | dev key | prod key | **never** | no |
| `R2_*` | yes | yes | no | yes (backups) |
| `RESEND_API_KEY`, `EMAIL_FROM` | optional | yes | no | no |
| `ENCRYPTION_KEY` | dev value | prod value (different) | no | no |
| `BACKUP_AGE_PUBLIC_KEY` | no | no | no | yes |
