# Privacy core: applies in every country

> Not legal advice. This is the baseline GurukulOS builds for every institute, wherever it is. Regional modules add stricter or extra rules on top (ADR-0011). India: [`dpdp.md`](dpdp.md). Before onboarding an institute in a new country, write its module and have a local lawyer review it.

## Compliance profile

Code never checks `country === "IN"` directly. It asks the institute's **compliance profile**, resolved from `institutes.country` in `src/convex/model/compliance/`:

```ts
type ComplianceProfile = {
  id: "default" | "IN" | string;
  minorAgeThreshold: number;          // under this → guardian consent required
  guardianConsentRequired: boolean;
  noticeLocales: string[];            // languages notices must be offered in
  breachAuthorityDeadlineHours: number | null;
  breachAuthorityName: string | null;
  minLogRetentionDays: number;
  preErasureNoticeHours: number | null;
  extraConsentPurposes?: string[];
};
```

| Profile | Minor age | Notice languages | Breach to authority | Log retention |
| --- | --- | --- | --- | --- |
| `default` (any country without a module) | 18 (safest common choice) | Institute's locale + English | Without delay (no fixed deadline set) | 365 days |
| `IN` (India, DPDP) | 18 | English + Hindi (or other Eighth Schedule languages) | Data Protection Board, detailed report within 72 hours | 365 days |
| future: `AR`, `EU`, `UK`, `US`… | per local law | per local law | per local law | per local law |

Tests cover each profile. A new profile needs a module doc plus lawyer sign-off.

## The core rules (everywhere)

1. **Purpose-based consent:**
   - `service`: required
   - `ai_improvement`: optional, off by default; covers using de-identified data to retrain our own models
   - `communications`: optional
   
   Never bundle purposes. Withdrawal is one tap. Every consent record stores the notice version.
2. **Minors:** below the profile's `minorAgeThreshold`, a guardian consents before the student can use anything. The flow is the same everywhere: a guardian link (email, or shared on WhatsApp or SMS), an adult account, and a confirmed relationship. An offline signed form can be recorded instead. Regions may require stronger verification.
3. **No trackers or ads:** no third-party analytics, ad pixels or data selling. Learning analytics exist only for the institute's teaching.
4. **Minimise:** collect only what a feature needs. Nothing personal goes to external AI (Layer 3 is off by default; if it's on, scrub first).
5. **Rights:** access/export, correction, erasure (anonymisation), grievance, and a named contact.
6. **Retention:**
   - active records while enrolled plus the institute-set period
   - financial records per local law
   - logs for at least the profile minimum (365 days default)
   - backups for 30 days
7. **Security:** TLS, encryption at rest, a role-based access matrix, two-factor on admin consoles, an insert-only audit log, nightly encrypted backups with a restore drill.
8. **Breach response:**
   1. Contain.
   2. Notify affected users and the institute without delay.
   3. Notify the authority per the profile.
   4. Write a postmortem.
9. **Roles:**
   - The institute is the data controller/fiduciary for its students.
   - GurukulOS is its processor, under a data processing agreement.
   - GurukulOS is a controller only for its own purposes (security logs, model improvement with consent).
10. **Cross-border:** disclose sub-processors and their locations. Check local transfer rules in each regional module.

## Feature checklist (every PR touching personal data)

- [ ] Which consent purpose covers it? Is it checked?
- [ ] Minimal data?
- [ ] Included in export and anonymisation?
- [ ] Audited?
- [ ] Anything leaving our infrastructure? Is it scrubbed?
- [ ] Minor gate in place (via the profile, not hard-coded)?
