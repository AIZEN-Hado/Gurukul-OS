# 0005. Every AI output goes through an educator review queue

- Status: superseded in part by 0010 (the LLM-drafting core is replaced by rules-first teacher tools; "no model output reaches students without educator approval" still applies)
- Date: 2026-12-01

## Context
- Field evidence:
  - Unrestricted AI help can raise practice scores and lower unaided performance later (Bastani et al., PNAS).
  - AI tutoring under teacher supervision showed large gains (Nigeria RCT).
- Wrong maths and physics answers damage an institute's trust quickly.
- The product's moat is the stream of educator corrections.

## Decision
- All model output is stored as an `ai_drafts` row with status `pending_review`.
- Only an educator (or an assistant if the institute allows it) can approve, edit or reject it, and only approval publishes.
- Every decision is logged as a `corrections` row.
- Students do not converse with a model directly in v1.

## Consequences
- Safer content, and labelled data from day one.
- Slower than auto-publishing. Mitigated by bulk approve for questions, flags that sort risky drafts first, and few-shot memory that raises quality.
- Any future direct-to-student AI feature needs a new ADR, Anthropic's minors safeguards re-checked, and a DPDP review.
