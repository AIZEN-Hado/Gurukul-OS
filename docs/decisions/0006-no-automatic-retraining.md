# 0006. Learn from corrections with few-shot memory now; train offline with manual promotion

- Status: accepted
- Date: 2026-12-01

## Context
- The owner wants models that improve from institute usage automatically.
- Risks of automatic retraining:
  - drift
  - learning from wrong or malicious corrections
  - inability to honour consent withdrawal and erasure
  - silent quality regressions
- The previous project's grader, trained on thin synthetic labels, generalised badly.
- DPDP requires purpose-specific consent for GurukulOS's own use of data, such as training.

## Decision
1. **Immediate learning:** few-shot retrieval of the same institute's approved or edited drafts into prompts (F-38). No training involved.
2. **Training:** offline only, from weekly de-identified snapshots of `training_eligible` corrections (consent + institute opt-in + de-identification). Small task-specific models only.
3. **Promotion:** a candidate must beat the active model on a frozen held-out set. It may run in shadow mode. The **owner** promotes it manually. Nothing retrains or deploys itself.

## Consequences
- The product still "gets better with use" from day one, safely.
- Withdrawals propagate: eligibility flips, and old snapshots expire after 4 weeks.
- More manual steps for the owner, which is intended.
- Check the AI provider's terms before training on data that includes model outputs. Train on educators' final text and decisions.
