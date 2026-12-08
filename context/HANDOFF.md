# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-08
- Agent: claude (Claude Code, owner's laptop)
- Branch: `design/foundation` (PR open to `AIZEN-Hado/Gurukul-OS`, not merged)

## What I did

- Owner approved a visual design plan: calm style everywhere (ADR-0014), placeholder brand, Hindi text later. Tasks T-025 to T-031.
- Built T-025: restyled the utilities, the UI kit and the template pages. GurukulOS pages themselves are still unstyled.

## Where I stopped

Waiting for the owner to approve the look from screenshots. Then merge the PR and do T-026 (shell and navigation: staff tabs Today, Batches, Homework, Tests; student Today, Homework, Tests, Doubts; parent Today, Progress, Fees, Announcements; the rest in "More") and T-027, and show screenshots again.

Separately, the site is still not on Vercel and Convex production is empty: no Vercel login (Q-18), and `npx convex deploy` was denied by the auto-mode permission check (Q-19). The design approval does not approve the deploy.

## Exact next step

Design: see above. Deploy, once the owner runs `npx vercel login` and approves production:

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
