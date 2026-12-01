# LOG: one entry per session (append only, newest at bottom)

Format:

```
## YYYY-MM-DD · agent · branch
- Did: …
- Tasks: T-xxx → status
- Next: …
```

---

## 2026-12-01 · claude · main
- Did: Wrote the planning docs, ADRs 0001 to 0009, the owner checklist, the agent prompts and the context system. Researched DPDP Rules timelines, AI provider terms for minors, and model pricing.
- Tasks: none started (planning).
- Next: T-001 scaffold monorepo.

## 2026-12-01 · claude · main
- Did: At the owner's request, removed AI co-author trailers from the history (force-pushed main once, while it held only the initial commit). Added the "no AI attribution" rule to AGENTS.md and conventions.
- Tasks: none.
- Next: T-001 scaffold monorepo. If you cloned before this rewrite, run `git fetch && git reset --hard origin/main`.

## 2026-12-01 · claude · main
- Did: Redesigned README.md (badges, feature grid, AI flow and architecture diagrams, moat, roadmap, docs index). Content unchanged in substance.
- Tasks: none.
- Next: T-001 scaffold monorepo.

## 2026-12-01 · claude · main
- Did: Owner direction update. ADR-0010: teacher-first, rules-first, no student AI; LLM optional and off. ADR-0011: universal privacy core plus India module. Rewrote ai-system.md, features Phase 3, TASKS Phases 3–4, data model (doubts, homework, signals), API, flows, README, vision, roadmap, tech stack, env, owner checklist. Added privacy-core.md.
- Tasks: none started.
- Next: T-001.

## 2026-12-01 · claude · main
- Did: Added the owner's "simplicity first" rule (AGENTS.md rule 12, conventions.md).
- Tasks: none.
- Next: T-001.

## 2026-12-01 · claude · main
- Did: Added the Claude Code agent team (.claude/agents: db-engineer, api-engineer, web-engineer on Sonnet high; qa-reviewer on Haiku xhigh) and docs/prompts/claude-team.md for the Opus-high lead.
- Tasks: none.
- Next: T-001.
