# Owner checklist: everything you (the human) must set up

Agents can't create accounts or log in for you. Do these in order. When an item is done, tell any agent "Q-n is done", and it will update `context/OPEN_QUESTIONS.md`.

**Golden rules**
- Never paste a key into a chat with an agent, a GitHub issue, or any file in this repo. **This repo is public.**
- Keys go in exactly three places:
  1. **Convex env vars**, set with `npx convex env set NAME value` (server secrets)
  2. the **Vercel** project settings (deploy key and public URLs)
  3. **GitHub** → Settings → Secrets (only if a workflow needs one)
- Turn on two-factor authentication for every account below. These accounts will hold children's data.
- Use one password manager entry per service.

---

## Step 0: Your laptop (about 15 minutes)

Install:
1. **Git**
2. **Node.js 24 LTS:** `nvm install 24` (or `fnm`).
3. **pnpm:** `corepack enable`. The version is pinned in `package.json`.
4. **age** (for backup encryption keys, Step 7): `brew install age`, `winget install FiloSottile.age`, or your Linux package manager.
5. Your agent: Claude Code and/or Codex CLI.

Then:
```sh
git clone https://github.com/AIZEN-Hado/Gurukul-OS.git
cd Gurukul-OS
pnpm install
```

## Step 1: Convex (Q-13, about 10 minutes, free)

1. convex.dev → sign up (GitHub login is fine).
2. In the repo folder, run this yourself (it asks you to log in and pick a team):
   ```sh
   npx convex dev --once --configure new --project gurukul-os
   ```
   It creates the project and your dev deployment and writes `.env.local` (git-ignored).
3. Set the dev env vars listed in `docs/setup/local-development.md` (auth secret, allowed host, console OTP channel).
4. Tell the agent "Q-13 is done".

## Step 2: Email with Resend (Q-6, about 10 minutes, free)

1. resend.com → sign up → API Keys → create a key.
2. Set it on Convex yourself: `npx convex env set RESEND_API_KEY re_...`
3. Until you have a domain, the sender is `GurukulOS <onboarding@resend.dev>` and mail only reaches your own Resend login address.
4. Later, with a domain: Resend → Domains → add it → add the DNS records → wait for "Verified", then `npx convex env set EMAIL_SEND_FROM "GurukulOS <no-reply@yourdomain>"`. Details: `docs/dev/07-email-verification.md`.

## Step 3: SMS for phone sign-in (Q-17, when anyone besides you tests)

In development, codes print to the Convex logs. For real users you need a channel:
1. **textbee** (quickest): an Android phone with a SIM sends the SMS. Install the app, get the API key and device id, and set them on Convex. Steps: `docs/dev/06-phone-otp.md`.
2. **Fast2SMS with DLT** (for scale): DLT registration of the sender id `GURUKU` and the message template. This takes days; start it early if the pilot is large.

## Step 4: Vercel (Q-14, about 15 minutes)

1. vercel.com → sign up with GitHub → allow access to the `Gurukul-OS` repo.
2. Don't create the project yet. When the agent reaches T-017, follow `docs/dev/08-environments-and-deployment.md` ("One-time setup (staging)").
3. Note: Vercel's free Hobby plan is for non-commercial use. Decide before the paid pilot whether to move to Pro (Q-14).

## Step 5: Google sign-in (Q-2, optional, about 15 minutes, free)

1. console.cloud.google.com → create a project → APIs & Services → OAuth consent screen (External).
2. Credentials → Create OAuth client ID → Web application. Authorized redirect URIs:
   - `http://localhost:5173/api/auth/callback/google`
   - `https://<your-site>/api/auth/callback/google`
3. Set them on Convex yourself: `npx convex env set GOOGLE_CLIENT_ID ...` and `GOOGLE_CLIENT_SECRET ...`.
4. Tell the agent; it turns on `providers.google` in `src/convex/auth.constants.ts`.

## Step 6: LLM API (Q-5, OPTIONAL, skip for now)

GurukulOS doesn't need an LLM to work (ADR-0010). Do this only if you later turn on optional educator drafting.

Your Claude.ai subscription does **not** include API usage. The API is billed separately.

1. platform.claude.com (Claude Console) → sign in → Billing → add $5 credit.
2. **Settings → Limits → set a monthly spend limit** (start with $5 to $10).
3. API Keys → create a key named `gurukul-dev`, and set it on Convex yourself: `npx convex env set ANTHROPIC_API_KEY ...`
4. Don't use Gemini for this product (ADR-0004).

## Step 7: Backup key (Q-16, about 5 minutes)

```sh
age-keygen -o gurukul-backup.key
# The "public key: age1..." line is BACKUP_AGE_PUBLIC_KEY.
# Store gurukul-backup.key OFFLINE (password manager attachment or USB). It is the only way to read backups.
```

Also decide where the encrypted nightly exports are kept (Q-16).

## Step 8: GitHub settings (about 10 minutes)

1. Repo → Settings → Code security: enable **Secret scanning** and **Push protection**.
2. Settings → Branches → protect `main` (require a PR and the **CI** check).
3. Decide on public vs private, and a license (Q-11).

## Step 9: Optional services

- **Runpod** (Phase 4 only): check your balance before any training job.
- **Razorpay** (Phase 5 only): needs business KYC (Q-7). Test keys can be made earlier at dashboard.razorpay.com.

## Step 10: Non-technical, before real students join

- [ ] **Q-10** Written pilot agreement with your coaching institute (free pilot; the institute is fiduciary and GurukulOS is processor; optional training opt-in; data deletion at the end; contact person).
- [ ] **Q-8** Lawyer review: privacy notice (English and Hindi), terms, DPA, parent-consent method, training consent. Name a grievance contact (email address).
- [ ] **Q-15** Confirm where data may be stored (Convex regions) with the lawyer and the institute.
- [ ] **Q-7** Talk to a CA about a legal entity (needed for Razorpay live and for invoices).
- [ ] Tell the institute's students and parents what AI is used for, and that teachers review everything.

## Quick reference: where each variable lives

| Variable | Where | Notes |
| --- | --- | --- |
| `CONVEX_DEPLOYMENT`, `PUBLIC_CONVEX_URL`, `PUBLIC_CONVEX_SITE_URL` | `.env.local` (written by `npx convex dev`) | not secret |
| `PUBLIC_APP_ENV` | Vercel, staging only | shows the Staging badge |
| `CONVEX_DEPLOY_KEY` | Vercel | from the Convex dashboard; secret |
| `BETTER_AUTH_SECRET` | Convex (dev and prod, different values) | `openssl rand -base64 32` |
| `BETTER_AUTH_ALLOWED_HOSTS`, `BETTER_AUTH_FALLBACK_URL` | Convex | the site's host and URL |
| `OTP_CHANNELS`, `OTP_ALLOW_CONSOLE` (dev only), `TEXTBEE_*`, `FAST2SMS_*`, `WHATSAPP_*` | Convex | `docs/dev/06-phone-otp.md` |
| `RESEND_API_KEY`, `EMAIL_SEND_FROM`, `BRAND_LOGO_URL` (optional) | Convex | `docs/dev/07-email-verification.md` |
| `ADMIN_USER_IDS` | Convex | your user id, for the operator admin dashboard |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (optional) | Convex | Step 5 |
| `ANTHROPIC_API_KEY` (optional, Layer 3) | Convex | **never** in a `PUBLIC_*` variable |
| `BACKUP_AGE_PUBLIC_KEY` | wherever the backup job runs (Q-16) | public key only |
