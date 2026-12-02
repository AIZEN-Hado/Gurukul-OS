# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-02
- Agent: claude (Claude Code, owner's laptop)
- Branch: `feat/sveltekit-convex-stack`, pushed to the owner's fork
- Remotes: `origin` = `metalfingerdev/Gurukul-OS` (the fork, where work is pushed), `upstream` = `AIZEN-Hado/Gurukul-OS` (the original)

## What I did

- The owner decided GurukulOS is built on their own **SvelteKit + Convex + Better Auth template** instead of the planned React + Hono + Supabase stack. The product stays the same; only the stack changed. Recorded as **ADR-0012**, which supersedes ADR-0001, 0002, 0003 and 0009.
- Copied the template in (T-011): code, CI, Vercel config, Playwright setup, the Convex agent skills, and its docs into `docs/dev/`. Not copied: its git history, `.vercel` link, `.env` files and the shop-only `store-app` skill. Renamed it GurukulOS with the template's `customize.py`.
- Rewrote the planning docs for the new stack: AGENTS.md (merged with the template's rules), CLAUDE.md, README, tech stack, overview, data model (Convex conventions), security, backend functions (`api.md`), AI system wording, conventions, testing, deployment, roadmap, local development, owner checklist, prompts, PR template, `.env.example`, `.gitignore`, the subagents (`backend-engineer`, `web-engineer`, `qa-reviewer`), F-01 and other feature wording, compliance sub-processors.
- Re-planned Phase 0 in TASKS: T-001 to T-010 dropped, T-011 to T-019 added. Owner questions Q-1, Q-3, Q-4 dropped; Q-13 to Q-17 added.

## Where I stopped

All checks pass locally (see STATE). The branch is pushed to the fork. No Convex deployment exists yet, so nothing has run against a real backend.

## Exact next step

1. **Owner:** Q-13. In the repo folder run `npx convex dev --once --configure new --project gurukul-os` yourself (it asks you to log in), then set the dev env vars from `docs/setup/local-development.md`.
2. **Owner:** decide where this branch is merged: into the fork's `main`, or as a PR to `upstream` (`AIZEN-Hado/Gurukul-OS`). CI runs on the PR (T-012). `gh` defaults to `upstream` for PRs since the fork was made.
3. **Next agent:** T-013 (sign in end to end on the dev deployment), then T-014 (base schema), T-015 (access guard; write the ADR on institutes vs Better Auth organizations first), T-016 (app shell). T-019 can be done any time.

## Commands to verify

```sh
pnpm install
npx tsc -p src/convex --noEmit
pnpm check
pnpm test
PUBLIC_CONVEX_URL=https://example.convex.cloud PUBLIC_CONVEX_SITE_URL=https://example.convex.site pnpm build
```

## Gotchas

- The repo is **public**. Never commit `.env.local` or any key. Server secrets are Convex env vars (`npx convex env set`).
- **Don't add new Convex function files before a dev deployment exists.** `src/convex/_generated/api.d.ts` only learns about new files when `npx convex dev` (or `npx convex codegen`) runs against a deployment; until then `pnpm check` fails on any `api.<newFeature>` reference.
- Docs older than 2026-12-02 may still say React, Hono, Supabase, Postgres, Drizzle, pg-boss or R2. ADR-0012 wins; fix the doc when you find one.
- Don't turn on the template's `organizations` flag without deciding T-015's ADR: it gives every new user, minors included, a "Personal Organization".
- Phone-only users have a placeholder `...@phone.invalid` email; never mail it. Invites and guardian links need a shareable link, not only email.
- `OTP_ALLOW_CONSOLE` is for dev only, never production.
- Don't build any student-facing AI (ADR-0010).
- No AI co-author or session trailers in commits or PRs.
