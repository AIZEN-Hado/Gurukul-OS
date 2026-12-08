# OPEN QUESTIONS: what only the owner can decide or do

Format: `Q-n`, status (`open` / `resolved YYYY-MM-DD: answer`), what is needed, which tasks it blocks.
Agents: add new items here when blocked. Owner: write the answer under the item, or tell any agent and it will record it. Never paste secret values here; this repo is public. Write "done, key added to .env and Render" instead.

Step-by-step instructions for accounts and keys: `docs/setup/owner-checklist.md`.

---

**Q-1 · dropped 2026-12-02 · Supabase projects.** Not needed: the stack moved to Convex (ADR-0012). See Q-13.

**Q-2 · open · Google sign-in (optional).** Create an OAuth client in Google Cloud and set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on Convex yourself (owner checklist Step 5). Without it, sign-in is phone OTP and email + password. Blocks: nothing.

**Q-3 · dropped 2026-12-02 · Render and Cloudflare accounts.** Not needed: the site runs on Vercel and the backend on Convex (ADR-0012). See Q-14.

**Q-4 · dropped 2026-12-02 · Cloudflare R2.** Not needed: files live in Convex storage (ADR-0012). Where backups go is Q-16.

**Q-5 · open, optional · LLM API key.** Only needed if you ever turn on optional Layer 3 (educator drafting, off by default, ADR-0010). If so, create an Anthropic key in the Claude Console (platform.claude.com), set a monthly spend limit, and set the key on Convex yourself (`npx convex env set ANTHROPIC_API_KEY ...`). Your Claude subscription does not cover API usage. Blocks: T-311 live calls only.

**Q-6 · open · Domain and email.** Create a Resend account and set `RESEND_API_KEY` on Convex yourself (owner checklist Step 2). Later, buy a domain and verify it in Resend so mail reaches everyone, not just you. Blocks: email sign-up in T-013 (key only); real email in T-102, T-110 (domain).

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

**Q-13 · resolved 2026-12-08: the laptop was already logged in; project `gurukul-os` created in team `guccigang` · Convex account and dev deployment.** Sign up at convex.dev, then in the repo folder run `npx convex dev --once --configure new --project gurukul-os` yourself (it asks you to log in, so an agent can't run it). Then set the dev env vars in `docs/setup/local-development.md`. Blocks: T-013, and through it all backend work (T-014 onward), because new Convex functions only get their types once a deployment exists.

**Q-14 · open · Vercel and the budget.** Create a Vercel account linked to GitHub (owner checklist Step 4). Vercel's free Hobby plan is for non-commercial use, so a paid pilot likely needs Vercel Pro, and later Convex's paid plan; together that may pass the $30 a month target in AGENTS.md rule 11. Check current prices and decide the budget before the paid pilot. Blocks: T-017.

**Q-15 · open · Where student data may be stored.** The old plan kept the database in Mumbai. Convex stores data in the regions it offers, which may not include India (check the Convex dashboard or docs when creating the production project). Confirm with the lawyer (Q-8) and the pilot institute (Q-10) that this is acceptable under DPDP and your agreement before real student data goes in. The site itself is served from Vercel's Mumbai region. Blocks: T-017 with real data; going live.

**Q-16 · open · Where encrypted backups are kept.** The nightly `npx convex export` (T-018) is encrypted with your `age` public key before it leaves the job. Decide where the encrypted files are kept for 30 days: for example a private storage bucket you own, or GitHub Actions artifacts (these are visible to anyone who can see the repo's Actions, so only encrypted files may go there). Convex's paid plan also has dashboard backups. Blocks: T-018.

**Q-17 · resolved 2026-12-08 for staging: textbee set up by the owner (DLT still needed for scale) · SMS for phone sign-in.** In development the codes print to the Convex logs. Before anyone else tests, set up textbee (an Android phone with a SIM sends the SMS); for scale, register the sender id `GURUKU` and the message template on DLT for Fast2SMS. Steps: `docs/dev/06-phone-otp.md`. Blocks: T-017 once others test; going live.

**Q-18 · resolved 2026-12-08: logged in · Vercel login.** In the repo folder run `npx vercel login` and finish it in the browser, then tell any agent. The agent can then create the Vercel project, make the Convex deploy key, set the settings and deploy. Blocks: T-017.

**Q-19 · resolved 2026-12-08: approved and deployed · Approve the production deploy.** An agent's `npx convex deploy` was denied by the permission check on 2026-12-08. Either run it yourself in the repo folder (`npx convex deploy`) or allow it when asked. It publishes the backend to the Convex production slot, used as staging. Blocks: T-017.

**Q-20 · resolved 2026-12-08: staging uses textbee; `OTP_ALLOW_CONSOLE` removed · Turn off sign-in codes in logs before others test.** Staging has `OTP_CHANNELS=console` and `OTP_ALLOW_CONSOLE=true`, fine only while you are the sole tester. Set up textbee (Q-17) or Resend (Q-6), then run `npx convex env set --prod OTP_CHANNELS textbee` and `npx convex env remove --prod OTP_ALLOW_CONSOLE`. Blocks: anyone else testing.
