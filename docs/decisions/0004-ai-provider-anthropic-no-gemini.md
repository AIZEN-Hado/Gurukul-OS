# 0004. Anthropic Claude as default AI provider; Gemini banned

- Status: accepted
- Date: 2026-12-01

## Context
- The earlier plan assumed Gemini Flash for cost reasons.
- Checking the Gemini API Additional Terms of Service (effective 23 March 2026) showed they forbid using the services as part of a website, application or other service "that is directed towards or is likely to be accessed by individuals under the age of 18". The pilot is a JEE coaching institute whose students are mostly 16 or 17. The free tier also uses submitted content to improve Google's products.
- Anthropic's usage policy allows organizations to build products for minors if they implement safeguards:
  - AI disclosure
  - a child-safety system prompt (if provided)
  - content moderation
  - monitoring and reporting
  - legal compliance stated publicly
  
  Anthropic may audit for compliance.
- OpenAI allows under-18 use with safeguards and requires zero data retention for under-13 data.
- Pricing (December 2026): Claude Haiku 5.5 is $0.10 input / $0.50 output per million tokens for prompts up to 100K tokens; Claude Sonnet 5.5 is $2 / $10.

## Decision
- Default provider: Anthropic. `AI_MODEL_FAST=claude-haiku-5-5`, `AI_MODEL_STRONG=claude-sonnet-5-5`, both configurable by env.
- OpenAI adapter as fallback (only after enabling its under-18 requirements for any student content).
- **No Gemini API anywhere in the product.**
- Implement Anthropic's minors safeguards as hard requirements (`docs/architecture/ai-system.md`).

## Consequences
- AI cost per draft is about $0.0003 on Haiku, which is lower than the earlier Gemini estimate.
- A dependency on one primary vendor, mitigated by the adapter interface and the fake provider.
- Re-check the providers' terms yearly and when adding a provider. Record changes here.

## Alternatives considered
- **Gemini:** prohibited for this audience.
- **Self-hosted open-weight models on Runpod:** no vendor terms issue, but GPU cost, ops burden and weaker maths quality at small sizes. Possible later for specific small tasks (Phase 4).
