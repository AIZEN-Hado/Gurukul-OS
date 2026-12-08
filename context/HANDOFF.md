# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-08
- Agent: claude (Claude Code, owner's laptop)
- Branch: `main`

## What I did

- Merged PR #3 (T-025, calm style, ADR-0014) after the owner approved it.
- With the owner's approval, deployed staging: **https://gurukul-os.vercel.app** (Vercel project `metalfingerdevs-projects/gurukul-os`, Node 24) on Convex production `reminiscent-rooster-651` (team `guccigang`). Syllabus loaded.

## Where I stopped

Staging is live. Checked: home, sign-in page in a browser without errors, and that a code request is accepted. **Nobody has completed a sign-in on staging yet.** No test data was created there.

## Exact next step

1. Staging sign-in now sends real SMS through textbee (set by the owner 2026-12-08; an earlier 401 was a wrong API key). Confirm with the owner that a full sign-in worked.
2. Design: T-026 (shell and navigation: staff tabs Today, Batches, Homework, Tests; student Today, Homework, Tests, Doubts; parent Today, Progress, Fees, Announcements; the rest in "More") and T-027, then show screenshots.

## How to deploy again

Deploys are manual; nothing deploys on push. From an up-to-date `main`, with the owner's approval:

```sh
pnpm dlx vercel@68.6.0 deploy --prod
```

The build runs `npx convex deploy`, so this also updates the production backend. `vercel link` adds a token to `.env.local` and a line to `.gitignore`; neither is needed.

## Commands to verify

```sh
pnpm check && npx tsc -p src/convex --noEmit && pnpm test && pnpm build
```

## Gotchas

- The repo is **public**. Never commit `.env.local` or any key.
- The textbee SMS wording avoids bank-OTP phrasing because Airtel drops it; keep it that way. A DLT template (Fast2SMS) is separate.
- Phone sign-in failures show in `npx convex logs --prod` as `[otp] no channel delivered`.
- If a plain push to GitHub fails on this laptop: `GIT_SSH_COMMAND="ssh -B wlo1" git push ssh://git@ssh.github.com:443/<owner>/Gurukul-OS.git <branch>`.
- There is no system Chromium; `nix shell nixpkgs#chromium` gives one.
- Don't build any student-facing AI (ADR-0010). No AI trailers in commits or PRs.
