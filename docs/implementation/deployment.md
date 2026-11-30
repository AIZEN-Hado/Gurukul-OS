# Deployment

## Environments

| | Local | Production |
| --- | --- | --- |
| Web | Vite dev server :5173 | Cloudflare Pages (project `gurukul-web`), custom domain `app.<domain>` |
| API + worker | `pnpm dev` :8787 | Render web service `gurukul-api`, region Singapore, `pnpm --filter api start` |
| Database / Auth | Supabase `gurukul-dev` project, or `supabase start` locally | Supabase `gurukul-prod` (Mumbai) |
| Files | R2 bucket with a `dev/` prefix, or a local MinIO / S3 mock | R2 `gurukul-files` |
| AI | `AI_PROVIDER=fake` by default; `anthropic` with a dev key when needed | `anthropic` with the spend limit set |
| Email | Logged to console (`EMAIL_TRANSPORT=console`) | Resend |

There is no separate staging environment in v1, to save cost. The dev Supabase project doubles as staging. Render preview environments can be added later.

## Build and run

- **Web:**
  - Cloudflare Pages build command `pnpm install --frozen-lockfile && pnpm --filter web build`, output `apps/web/dist`.
  - Env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_API_URL`.
  - SPA fallback via `_redirects` (`/* /index.html 200`).
- **API:**
  - Render build `pnpm install --frozen-lockfile && pnpm --filter api build`, start `pnpm --filter api start`.
  - Health check path `/health`. All server env vars are set in the Render dashboard.
- **Worker:** runs inside the API process (`WORKER_ENABLED=true`). To split it out later, create a Render background worker running `pnpm --filter api worker` and set `WORKER_ENABLED=false` on the web service.

## Migrations

- Never run automatically on boot.
- Production migration is a manual GitHub Action (`.github/workflows/migrate.yml`, `workflow_dispatch`) using the `DIRECT_DATABASE_URL` secret. It runs `pnpm db:migrate` and prints the applied migrations.
- Order for a release with migrations:
  1. Migrate (additive changes only).
  2. Deploy the API.
  3. Deploy the web app.
  4. Later releases remove old columns.

## Release flow

1. A PR is merged to `main` with CI green.
2. Render auto-deploys the API from `main`. Cloudflare Pages auto-deploys the web app from `main`.
3. If the PR includes migrations, run the migrate workflow **before** merging. Migrations must be backward compatible with the running code.
4. Smoke check: `/health`, log in, open a batch. Record the deploy in `context/STATE.md` if it changed what's live.

## Rollback

- Render: redeploy the previous successful deploy from the dashboard.
- Cloudflare Pages: roll back to the previous deployment.
- Database: forward-fix with a new migration. Restore from backup only for data loss (see below).

## Backups (T-010)

- `.github/workflows/backup.yml`, nightly at 21:30 UTC (03:00 IST):
  1. `pg_dump --format=custom` using `DIRECT_DATABASE_URL`
  2. encrypt with `age -r $BACKUP_AGE_PUBLIC_KEY`
  3. upload to R2 `gurukul-backups/YYYY/MM/DD.dump.age`
  4. delete objects older than 30 days
- **Restore drill**, once per phase:
  1. Download the latest backup.
  2. Decrypt with the owner's offline private key.
  3. `pg_restore` into the dev project.
  4. Run the smoke tests.
  5. Record the date in STATE.

## Keeping free tiers alive

- Supabase Free pauses after about a week without activity. The nightly backup job queries the database, which keeps it active. Upgrade to Pro before relying on it for paying institutes.
- Render Free sleeps after inactivity, so the first request is slow. Upgrade to Starter when the pilot goes live, because test-taking can't wait for a cold start.

## Domains

- `app.<domain>` → Cloudflare Pages
- `api.<domain>` → Render custom domain
- Email sending domain verified in Resend (SPF, DKIM records in Cloudflare DNS)
