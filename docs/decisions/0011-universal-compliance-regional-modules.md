# 0011. Universal privacy core with regional compliance modules

- Status: accepted
- Date: 2026-12-01

## Context
- GurukulOS is meant for institutes anywhere: India, Argentina, the UK, and so on. The first pilot is in India, where the DPDP Act applies.
- Hard-coding India-specific rules (age 18 for parental consent, DPDP notices) would break other countries. Ignoring them would break India.

## Decision
- A **universal privacy core** applies everywhere:
  - purpose-based consent
  - guardian consent for minors
  - data minimisation
  - access, correction, erasure and export
  - audit log
  - breach response
  - no trackers or ads
  
  See `docs/compliance/privacy-core.md`.
- **Regional modules** add or tighten rules, selected by `institutes.country`, through a `compliance_profile` resolved in code:
  - minor age threshold
  - required notice languages
  - breach deadlines
  - retention minimums
  - extra screens or records
- First module: **India (DPDP)**, in `docs/compliance/dpdp.md`.
- Countries without a module get the core with safe defaults (minor age 18, the strictest common choice) until a module is written.
- Adding a country means writing a module doc, adding a profile in `src/convex/model/compliance/` (was `packages/shared/compliance/` before ADR-0012), adding tests, and having a lawyer review it before onboarding an institute there.

## Consequences
- One codebase works worldwide. India's requirements become extra steps, not the whole design.
- Every compliance rule in code reads from the profile, never from hard-coded country checks scattered around.
