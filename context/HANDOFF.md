# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-08
- Agent: claude (Claude Code, owner's laptop)
- Branch: `main`. PR #2 (`feat/complete-and-deploy`) passed CI and was squash-merged into `AIZEN-Hado/Gurukul-OS`.

## What I did

- Created the Convex project `gurukul-os` (team `guccigang`) and ran the app against it for the first time. Set the dev env vars and seeded the syllabus.
- Fixed sideways scrolling on narrow phones. Added math rendering (KaTeX), answer-key correction with re-marking, per-question results, CSV question import, erasure of a person's records, and a web manifest.

## Where I stopped

The site is not on Vercel and Convex production is empty. Two things block it: no Vercel login (Q-18), and `npx convex deploy` was denied by Claude Code's auto-mode permission check, so the owner has to approve it or run it. Don't work around that denial.

## Exact next step (after the owner runs `npx vercel login`)

1. `git checkout main && git pull upstream main`.
2. `npx vercel link` (new project `gurukul-os`), note the real `*.vercel.app` domain.
3. `npx convex deploy` (production slot, used as staging). Needs the owner's explicit approval, or the owner runs it.
4. On production: `npx convex env set --prod` for `BETTER_AUTH_SECRET` (new), `BETTER_AUTH_ALLOWED_HOSTS`, `BETTER_AUTH_FALLBACK_URL`, then `npx convex run --prod topics/mutations:seedJee`.
5. Sign-in needs `OTP_CHANNELS` (textbee, or `console` + `OTP_ALLOW_CONSOLE=true` only while the owner is the sole tester) or `RESEND_API_KEY` + `EMAIL_SEND_FROM`. Ask the owner.
6. `npx convex deployment token create vercel` for the production deployment (check `--help`), add it to Vercel as `CONVEX_DEPLOY_KEY` with `PUBLIC_CONVEX_SITE_URL`, `PUBLIC_APP_ENV=staging`, `ENABLE_EXPERIMENTAL_COREPACK=1`. Never print the key.
7. Check the Vercel project uses Node 24 (as CI does), then `npx vercel deploy --prod` from `main`.
8. Confirm it really built: `ignoreCommand` in `vercel.json` skips the build when `VERCEL_GIT_COMMIT_REF` is empty or not `main`. If a CLI deploy was skipped, change it to skip only when the ref is set and isn't `main`.
9. Git deploys on push need Vercel's GitHub app on `AIZEN-Hado`; without it, keep deploying with the CLI.

## Commands to verify

```sh
pnpm check && npx tsc -p src/convex --noEmit && pnpm test && pnpm build
```

## Gotchas

- The repo is **public**. Never commit `.env.local` or any key.
- If a plain push to GitHub fails on this laptop: `GIT_SSH_COMMAND="ssh -B wlo1" git push ssh://git@ssh.github.com:443/<owner>/Gurukul-OS.git <branch>`.
- There is no system Chromium; `nix shell nixpkgs#chromium` gives one.
- Don't build any student-facing AI (ADR-0010). No AI trailers in commits or PRs.
