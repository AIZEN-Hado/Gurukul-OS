# Local development

Prerequisites: Step 0 of `docs/setup/owner-checklist.md`. These steps become runnable once T-001 to T-006 are done. Agents should update this file whenever commands change.

## First run

```
nvm use                     # Node 24 from .nvmrc
corepack enable
pnpm install
cp .env.example .env        # fill in dev values (or leave AI_PROVIDER=fake, EMAIL_TRANSPORT=console)
pnpm db:migrate             # applies migrations to DATABASE_URL / DIRECT_DATABASE_URL
pnpm db:seed                # demo institute "Demo Classes", JEE syllabus, sample users
pnpm dev                    # web on :5173, API on :8787 (worker inside API)
```

## Without any cloud accounts

- **Database:** either run `supabase start` (needs Docker) and use the local URLs it prints, or `docker run -p 5432:5432 -e POSTGRES_PASSWORD=postgres postgres:17` plus the test auth mode below.
- **Auth:** set `AUTH_MODE=dev` (development only, refused when `NODE_ENV=production`). The API then accepts tokens signed by the local test JWKS, and the web shows a "dev login as…" picker for seeded users.
- **AI:** `AI_PROVIDER=fake` returns fixture drafts.
- **Email:** `EMAIL_TRANSPORT=console` prints emails to the API log.
- **Files:** set `R2_*` to a local MinIO container, or use the in-memory S3 mock (tests).

(T-003, T-006 and T-109 implement these switches. `AUTH_MODE` is already listed in `.env.example`.)

## Everyday commands

```
pnpm dev                 # everything
pnpm --filter web dev    # web only
pnpm --filter api dev    # API only
pnpm test                # all tests
pnpm test -- --watch
pnpm lint && pnpm typecheck
pnpm db:generate         # after editing packages/db/src/schema
pnpm db:studio           # Drizzle Studio
pnpm eval questionGenerate --live   # real model; costs money
```

## Troubleshooting

- **Cannot connect to the database from CI or a laptop:** use the Supabase *session pooler* string (IPv4) rather than the direct connection (IPv6 by default).
- **JWT verification fails:** check that `SUPABASE_URL` matches the project issuing the token, and whether the project uses JWKS (asymmetric keys) or the legacy secret.
- **The Supabase dev project is paused:** open the dashboard and restore it. Free projects pause after about a week idle.
