# Deployment

GurukulOS deploys the template's way: Vercel for the site, Convex for the backend, both from `main`. The full setup (deploy keys, env vars per environment, rollback, moving to production) is in `docs/dev/08-environments-and-deployment.md`. This file records GurukulOS's choices.

## Environments

| | Local | Staging | Production (later) |
| --- | --- | --- | --- |
| Site | `pnpm dev` on :5173 | Vercel project `gurukul-os`, `<project>.vercel.app`, from `main` | Vercel, `app.<domain>` |
| Backend | your Convex dev deployment (`npx convex dev`) | the Convex project's production slot, used as staging | a separate Convex project |
| Phone OTP | `console` channel (codes in `npx convex logs`) | `console` only while the owner is the sole tester, then textbee | textbee, then Fast2SMS with DLT |
| Email | Resend test sender (`onboarding@resend.dev`, reaches only the owner) | the same until the domain is verified | Resend on the verified domain |
| AI | `fake` provider | off | off unless the owner enables Layer 3 |

The pilot institute's real data goes only into production, never into staging.

## How a deploy works

1. A PR runs CI (`.github/workflows/ci.yml`): `pnpm check`, Convex type-check, `pnpm test`, `pnpm build`. It must be green to merge.
2. A merge to `main` triggers the Vercel build (`vercel.json`): `npx convex deploy --cmd 'pnpm build'` pushes `src/convex` to the deployment named by `CONVEX_DEPLOY_KEY`, then builds the site against it. Other branches are skipped.
3. The site runs in Vercel region `bom1` (Mumbai), set in `vite.config.ts`.
4. Smoke check: sign in, open an institute. Record the deploy in `context/STATE.md` if it changed what's live.

Agents never run `npx convex deploy` or `--prod` commands unless the owner asks in that session.

## Schema changes on a live deployment

Convex refuses a deploy whose schema doesn't fit the existing data. Change shape in steps (widen, migrate with `@convex-dev/migrations`, narrow), as described in `docs/implementation/conventions.md`. Take an export first once real data exists.

## Rollback

- Site: Vercel → Deployments → promote the last good one.
- Functions: revert the commit on `main` (they deploy with the site). Schema changes can't be undone by code alone, so keep them backward compatible.
- Data: forward-fix with a migration. Restore from an export only for data loss.

## Backups (T-018)

- A nightly job runs `npx convex export --path <file>` against production with a deploy key, encrypts the zip with `age -r $BACKUP_AGE_PUBLIC_KEY`, and stores it where the owner decides (Q-16). Keep 30 days.
- **Restore drill**, once per phase:
  1. Download the latest backup.
  2. Decrypt it with the owner's offline private key.
  3. `npx convex import` into a dev deployment (never production).
  4. Run the smoke checks.
  5. Record the date in STATE.
- Convex's paid plan also has scheduled backups in the dashboard; use them too once on that plan.

## Domains

- `app.<domain>` → Vercel
- The email sending domain verified in Resend (SPF and DKIM records at the DNS provider)
- Convex URLs stay on `*.convex.cloud` / `*.convex.site` unless a custom domain is set up later
