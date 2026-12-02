# 0010. Teacher-first, rules-first intelligence; no student-facing AI

- Status: accepted
- Date: 2026-12-01
- Deciders: owner, claude
- Supersedes: the LLM-drafting core of ADR-0005. ADR-0004 still applies whenever an LLM is used.

## Context
- Students already have free ChatGPT and Gemini. A student-facing "Ask AI" or solver adds nothing, invites misuse (copying homework), and costs money.
- The owner's direction: GurukulOS helps **teachers run classes**. It doesn't answer students.
- Most "smart" features (grouping doubts, suggesting past answers, finding weak topics, spotting struggling students) are solvable with keys, database queries, text search and simple algorithms (Convex since ADR-0012).
- Trained models already exist in classlyai and can be reused for the few cases where rules aren't enough.

## Decision
- **Layer 1, rules, queries and algorithms:** the default and the core of the product.
- **Layer 2, our own small models** (reused classlyai grader and reranker on CPU): optional, suggestions to educators only.
- **Layer 3, LLM API:** optional, off by default, educator-only drafting with a hard cap.
- No student-facing AI chat, solver or answer generation.
- Doubts are signals and tasks for educators (inbox, grouping, next-class brief), not questions for a bot.

## Consequences
- AI running cost is about $0. No GPU in production. Every suggestion can be explained.
- The moat becomes the institute's own answer bank, hint ladders, question bank and signal history, plus educator labels for later retraining.
- Moving a feature up a layer needs usage data showing the lower layer fails, and an ADR.
