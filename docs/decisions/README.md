# Architecture Decision Records

One file per decision: `NNNN-short-title.md`. Read the relevant ADRs before changing anything they cover. To change a decision, write a new ADR that supersedes the old one, and update the old one's status line.

| ADR | Decision | Status |
| --- | --- | --- |
| [0001](0001-typescript-monorepo-stack.md) | TypeScript pnpm monorepo: React + Vite, Hono, Drizzle | superseded by 0012 |
| [0002](0002-api-only-database-access.md) | The browser never touches the database; API is the only path; `app` schema + RLS deny-all | superseded by 0012 (intent kept) |
| [0003](0003-postgres-job-queue.md) | pg-boss on Postgres for jobs; no Redis | superseded by 0012 (intent kept) |
| [0004](0004-ai-provider-anthropic-no-gemini.md) | Anthropic Claude default, OpenAI fallback, Gemini banned | accepted |
| [0005](0005-educator-review-queue.md) | Every AI output goes through an educator review queue | superseded in part by 0010 |
| [0006](0006-no-automatic-retraining.md) | Offline training with manual promotion; no auto-retraining | accepted |
| [0007](0007-never-hold-institute-fees.md) | GurukulOS never receives or pools institute fees | accepted |
| [0008](0008-pwa-not-native.md) | PWA instead of native apps | accepted |
| [0009](0009-hosting.md) | Supabase (Mumbai) + Render (Singapore) + Cloudflare Pages and R2 | superseded by 0012 |
| [0010](0010-teacher-first-rules-first.md) | Teacher-first, rules-first; no student-facing AI; models and LLM optional | accepted |
| [0011](0011-universal-compliance-regional-modules.md) | Universal privacy core + regional modules (India DPDP first) | accepted |
| [0012](0012-sveltekit-convex-better-auth-stack.md) | Owner's template: SvelteKit + Convex + Better Auth, on Vercel | accepted |
| [0013](0013-institutes-own-tables.md) | Institutes, memberships and invites are GurukulOS tables, not Better Auth organizations | accepted |
| [0014](0014-calm-visual-style.md) | One calm visual style everywhere: 1px borders, no hard shadows | superseded by 0015 |
| [0015](0015-blackboard-visual-identity.md) | Visual identity: the blackboard and the register; Anek Latin headings; plain-HTML house style | accepted |

## Template

```markdown
# NNNN. Title

- Status: proposed | accepted | superseded by NNNN
- Date: YYYY-MM-DD
- Deciders: owner / agent name

## Context
What forces are at play? What problem are we solving?

## Decision
What we will do.

## Consequences
Good, bad, and what it rules out. What would make us revisit it.

## Alternatives considered
Option, and why not.
```
