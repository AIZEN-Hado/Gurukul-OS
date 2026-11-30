# OPEN QUESTIONS: what only the owner can decide or do

Format: `Q-n`, status (`open` / `resolved YYYY-MM-DD: answer`), what is needed, which tasks it blocks.
Agents: add new items here when blocked. Owner: write the answer under the item, or tell any agent and it will record it. Never paste secret values here; this repo is public. Write "done, key added to .env and Render" instead.

Step-by-step instructions for accounts and keys: `docs/setup/owner-checklist.md`.

---

**Q-1 · open · Supabase projects.** Create two projects in region **Mumbai (ap-south-1)**: `gurukul-dev` and `gurukul-prod`. Put their keys in your local `.env` (dev) and in Render (prod). Blocks: T-006 end to end, T-009.

**Q-2 · open · Google OAuth for login (optional, recommended).** Create an OAuth client in Google Cloud and add it in Supabase → Auth → Providers. Without it, login is email OTP only. Blocks: nothing hard.

**Q-3 · open · Render and Cloudflare accounts.** Render (API) and Cloudflare (Pages for the web app, R2 for files). Connect GitHub to both. Blocks: T-009.

**Q-4 · open · Cloudflare R2.** Create buckets `gurukul-files` and `gurukul-backups` and an API token with read/write on both. Blocks: T-009, T-010, real uploads in T-109.

**Q-5 · open, optional · LLM API key.** Only needed if you ever turn on optional Layer 3 (educator drafting, off by default, ADR-0010). If so, create an Anthropic key in the Claude Console (platform.claude.com) and set a monthly spend limit. Your Claude subscription does not cover API usage. Blocks: T-311 live calls only.

**Q-6 · open · Domain and email.** Buy a domain, then verify it in Resend for sending email. Blocks: real email in T-102, T-110.

**Q-7 · open · Legal entity and Razorpay.** Razorpay live mode needs business KYC. Decide the entity type (proprietorship, LLP or Pvt Ltd) with a CA. Online fee collection uses each institute's own Razorpay account; GurukulOS never holds fees. Blocks: T-502 only. v1 records cash and UPI payments manually.

**Q-8 · open · Lawyer review (DPDP).** Before real student data goes in, have a lawyer review:
- the privacy notice and terms
- the data processing agreement with the institute
- whether retraining our own models on educator grading decisions is allowed under your consent design
- whether the institute qualifies for the DPDP "educational institution" exemption for its own processing (it does **not** automatically cover GurukulOS's model training)

Also name a grievance contact. Blocks: T-506; going live with real minors' data.

**Q-9 · open · Pricing.** v1 is free for the first institute. Decide later what institutes pay (the earlier plan's hypothesis was about ₹1,200 / $15 a month per educator). Blocks: T-501.

**Q-10 · open · First institute agreement.** A short written agreement with your coaching institute covering:
- the free pilot
- who is fiduciary and who is processor
- the training-use opt-in
- data deletion when the pilot ends
- a contact person

Blocks: going live.

**Q-11 · open · Repository visibility and license.** The repo is public, so anyone can read the plans and code. Decide whether to keep it public (choose a license, e.g. AGPL-3.0 or MIT) or make it private. Blocks: nothing technical.

**Q-12 · open · Brand.** Logo, colours and app icon. Placeholders are fine until launch. Blocks: nothing.
