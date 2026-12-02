# Local development

Prerequisites: Step 0 of `docs/setup/owner-checklist.md`. More detail on each step: `docs/dev/02-getting-started.md`.

## First run

```sh
pnpm install

# First time only. It asks you to log in to Convex and pick a team, so run it yourself
# (an agent's shell can't answer the prompts). It creates your dev deployment, writes
# .env.local and pushes the functions.
npx convex dev --once --configure new --project gurukul-os
```

Then set the Convex env vars on your **dev** deployment (once):

```sh
npx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
npx convex env set BETTER_AUTH_ALLOWED_HOSTS "localhost:5173"
npx convex env set BETTER_AUTH_FALLBACK_URL "http://localhost:5173"

# Phone OTP without a real SMS channel: codes are printed to `npx convex logs`.
# Dev only. Never set OTP_ALLOW_CONSOLE on production.
npx convex env set OTP_CHANNELS console
npx convex env set OTP_ALLOW_CONSOLE true

# Email verification (Resend). Set the key yourself; don't paste it into an agent chat.
npx convex env set RESEND_API_KEY re_...
npx convex env set EMAIL_SEND_FROM "GurukulOS <onboarding@resend.dev>"
```

Without a verified domain, Resend only delivers to the email address of the Resend account itself.

## Everyday

Two terminals:

```sh
npx convex dev     # keeps src/convex in sync with your dev deployment and regenerates _generated/
pnpm dev           # http://localhost:5173
```

Sign in at http://localhost:5173/signin. For phone sign-in, the code appears in `npx convex logs`.

## Checks

```sh
pnpm check                       # Svelte + TS, must be 0 errors
npx tsc -p src/convex --noEmit   # Convex functions
pnpm test                        # Vitest
pnpm test:e2e                    # Playwright against your dev deployment (docs/dev/09-testing.md)
pnpm build
```

## Troubleshooting

- **`api.<feature>` is missing in the types:** `npx convex dev` isn't running, or failed. Its terminal shows the error.
- **Phone sign-in fails:** `OTP_CHANNELS` isn't set on the dev deployment. See above.
- **Email sign-up fails:** `RESEND_API_KEY` or `EMAIL_SEND_FROM` isn't set, or the address isn't the Resend account's own (until a domain is verified).
- **Signed in, but pages say signed out:** check `BETTER_AUTH_ALLOWED_HOSTS` and `BETTER_AUTH_FALLBACK_URL` match the URL you opened.
