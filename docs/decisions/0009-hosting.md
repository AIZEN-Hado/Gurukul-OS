# 0009. Hosting: Supabase (Mumbai), Render (Singapore), Cloudflare Pages and R2

- Status: superseded by 0012 (2026-12-02)
- Date: 2026-12-01

## Context
- The budget is under $30 a month and users are in India.
- The owner already has Render and Supabase experience.

## Decision
- **Database and auth:** Supabase in Mumbai (`ap-south-1`): dev and prod projects on the Free plan; Pro ($25) once institutes pay.
- **API and worker:** Render web service in Singapore (the nearest Render region to India). Free plan in development, Starter (about $7) when the pilot goes live.
- **Web:** Cloudflare Pages.
- **Files and backups:** Cloudflare R2 (10 GB free, no egress fees).
- **CI, migrations, backups:** GitHub Actions.

## Consequences
- About $0 to $13 a month before revenue (see `docs/architecture/tech-stack.md`).
- Supabase Free has no backups and pauses when idle, which our nightly backup job addresses. Render Free cold starts are unacceptable for live tests, so upgrade before the pilot runs tests.
- Moving the API to another host is easy (a plain Node server). Moving off Supabase means re-hosting Postgres and Auth, which is acceptable because the data is standard Postgres.
