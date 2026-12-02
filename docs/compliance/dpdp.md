# India module: DPDP Act requirements

> **Regional module** (ADR-0011). Everything in [`privacy-core.md`](privacy-core.md) applies first. This file adds what India's DPDP Act and Rules require for institutes with `country = IN` (compliance profile `IN`).

> Not legal advice. This translates the Digital Personal Data Protection Act 2023 and the DPDP Rules 2025 into build requirements. The owner must have a lawyer review the notices, the institute agreement and the training-data design before real student data is used (`context/OPEN_QUESTIONS.md` Q-8).

## Timeline

- The DPDP Rules were notified on **13 November 2025**, with a phased rollout.
- The core duties apply from **13 May 2027**:
  - notice and consent
  - security safeguards
  - breach reporting
  - children's data
  - data principal rights
  - retention and erasure
- **GurukulOS builds for these from day one.** Retrofitting consent onto existing data is much harder than collecting it correctly.

Reported maximum penalties are severe (in the hundreds of crores of rupees for security failures and children's-data violations), so treat these requirements as hard constraints.

## Roles

| Processing | Data fiduciary (decides why and how) | Data processor |
| --- | --- | --- |
| Running classes, tests, attendance, fees for an institute | The **institute** | **GurukulOS** (acts on the institute's instructions under a written agreement) |
| Product analytics, security logs, AI improvement and model training | **GurukulOS** (decides its own purpose) | Convex, Vercel, Resend, the SMS / WhatsApp OTP provider, Anthropic if Layer 3 is on (sub-processors) |

Consequences:
- GurukulOS needs a **data processing agreement** with each institute (Q-10).
- For the purposes where GurukulOS is a fiduciary, such as training, **it must obtain its own consent** and can't rely on the institute's admission form.
- Every sub-processor must have a contract with security obligations; their standard DPAs usually suffice. Keep a list in the privacy notice.

## Consent and notice (F-06)

- **Separate purposes:**
  - `service`: required
  - `ai_improvement`: optional, off by default
  - `communications`: optional
  
  Never bundle them. Never make the service conditional on `ai_improvement`.
- **Notice content** (itemised, plain language, per purpose):
  - what data is collected
  - why
  - how to withdraw consent
  - how to exercise rights
  - how to complain to the Data Protection Board
  
  Offer English and Hindi (the Act allows English or any language in the Eighth Schedule of the Constitution).
- **Record every consent:** subject, grantor, purpose, notice version, method, timestamp. Withdrawal must be as easy as granting (one tap in settings) and effective going forward.
- **No dark patterns:** equal-weight Accept and Decline buttons for optional purposes; nothing pre-ticked.

## Children (under 18 in India)

- **Verifiable parental consent** is required before processing a child's personal data, plus a ban on tracking, behavioural monitoring and targeted advertising directed at children.
- The Rules (Fourth Schedule) exempt an **educational institution** from these duties **only** for tracking and behavioural monitoring for its educational activities or for the safety of enrolled children.

What we build:
1. **Detect minors from DOB** at sign-up. DOB is required.
2. **Parent consent flow:**
   1. The student enters a parent email.
   2. The parent gets a link, signs in or creates an adult account (DOB confirms 18+), declares the relationship, and grants or declines each purpose.
   3. A `guardianships` row records the verification method.
   
   **Alternative:** the institute records offline consent from its signed admission form, with a scan uploaded as evidence (`parent_offline_form`).
   
   **Lawyer to confirm:** the Rules require verifying that the parent is an identifiable adult, and mention options such as identity details already held or a virtual token (e.g. DigiLocker). A DigiLocker-based verification may be needed later.
3. Until `service` consent exists, the student sees only the waiting screen. No content and no AI.
4. **No tracking or behavioural monitoring of children beyond the educational purpose:**
   - no third-party analytics or ad SDKs anywhere in the product
   - no cross-site identifiers
   - no profiling for marketing
   - learning analytics (topic accuracy, attendance) exist only for the institute's teaching and are shown to the student, parent and educators
   - test-integrity signals (tab-switch counts) are off by default; if an institute turns them on, the notice must disclose it
5. **The exemption does not cover GurukulOS's own purposes.** Model training on a minor's content needs the parent's `ai_improvement` consent.
6. **No ads, ever.** No selling or sharing data for marketing.

## Data principal rights (F-13)

| Right | Implementation |
| --- | --- |
| Access (summary of data and processing, and who it was shared with) | `GET /v1/me/export` returns a zip with JSON for every table row linked to the user, plus a human-readable summary and the sub-processor list |
| Correction and completion | Profile edits; other fields through a correction request to the institute owner |
| Erasure | Request → owner review → anonymisation job (below). Also triggered automatically when the purpose ends (see retention) |
| Grievance redressal | In-app form, SLA timer, named grievance contact in the notice. Target a response within 7 days; check the Rules' outer time limit with the lawyer |
| Nominate (someone to act on death or incapacity) | `data_requests.type = nomination`, stored and honoured manually in v1 |

## Retention and erasure

| Data | Keep | Then |
| --- | --- | --- |
| Active student records | While enrolled, plus a period set by the institute (default 1 year after leaving) | Anonymise. **Notify the user at least 48 hours before erasure** where the Rules require it |
| Fee and payment records | As required by tax and accounting law (CA to confirm; commonly several years) | Minimise to amount, date, receipt number and pseudonymous id |
| Audit log, access logs, traffic data | **At least 1 year** (DPDP Rules, security safeguards and retention) | Delete after 1 year unless under investigation |
| Doubts, submissions and labels linked to a person | Same as the linked record | Anonymised with it |
| Training snapshots | Newest 4 weekly snapshots | Older ones deleted, so withdrawals propagate |
| Backups | 30 days | Rolling deletion |

**Anonymisation job:**
1. Replace name and email with placeholders or a hash.
2. Null phone, DOB and parent links.
3. Delete files and doubt images from Convex storage.
4. Scrub free-text fields authored by the user (doubts) or delete them.
5. Exclude the user's rows from label exports (`model_suggestions`, homework marks).
6. Write the audit entry `user.anonymise`.

Test it end to end.

## Security safeguards (minimum, from the Rules)

- Encryption in transit (TLS) and at rest (managed by Convex and Vercel); field encryption for per-institute secrets.
- Access control: the role matrix, least-privilege DB roles, and two-factor on every admin console (owner checklist).
- Logging and monitoring of access: `audit_log` plus platform logs, **retained at least 1 year**.
- Backups and continuity: nightly encrypted backups and a restore drill.
- Contracts with processors containing security obligations.

## Breach response

1. **Detect and contain** (revoke keys, block access).
2. **Notify each affected user without delay:** what happened, likely consequences, what we did, what they can do, and a contact.
3. **Notify the Data Protection Board without delay, then a detailed report within 72 hours** of becoming aware:
   - nature, extent, timing and location
   - likely impact
   - mitigation
   - cause
   - who was responsible, if known
   - proof of user notifications
4. Notify the affected institute immediately, because it is the fiduciary for its students.
5. Write a postmortem in `docs/incidents/` (create the folder when needed; no personal data in the repo).

Keep a breach runbook with contacts at `docs/compliance/breach-runbook.md` (T-505).

## Cross-border transfer

- The site is served from Vercel's Mumbai region. The database is wherever the Convex deployment's region is; confirm this is acceptable before real data goes in (Q-15).
- Some sub-processors (Convex, Resend, Anthropic if enabled) may process data outside India. DPDP allows transfers except to countries the government restricts, so check the restricted list when it is published.
- Disclose sub-processor locations in the notice.
- Minimise what goes out: the AI scrubber, and no student identities in prompts.

## Other countries

This module applies only to `country = IN`. Institutes elsewhere get [`privacy-core.md`](privacy-core.md) plus their own regional module (ADR-0011). Examples of what a module must cover: GDPR / UK GDPR (EU, UK), COPPA and FERPA (US), and Argentina's personal data law.

## Checklist for every feature touching personal data

- [ ] Which purpose does this processing fall under? Is consent checked?
- [ ] Is the data minimal? Could we store less?
- [ ] Is it included in the export and handled by the anonymisation job?
- [ ] Is access audited?
- [ ] Does anything leave our infrastructure (AI, email)? Is it scrubbed or minimised?
- [ ] Any minors' data? Is the parent-consent gate in place?
