## What and why

<!-- One or two sentences. -->

Task: T-___

## How it was tested

- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass locally
- [ ] New or changed endpoints have a cross-tenant (404) test
- [ ] Screenshots attached for UI changes (phone width 360px and desktop)

## Safety checks

- [ ] No secrets, `.env` files, or real personal data in this diff
- [ ] No student-facing AI; any model output reaches students only after educator approval
- [ ] Personal data changes are covered by export, anonymisation and audit (see `docs/compliance/privacy-core.md` checklist)
- [ ] New env vars added to `.env.example` and `docs/setup/owner-checklist.md`

## Context

- [ ] `context/STATE.md`, `context/HANDOFF.md`, `context/TASKS.md`, `context/LOG.md` updated
- [ ] ADR added if a real technical choice was made

## Owner action needed

<!-- None, or exact steps / OPEN_QUESTIONS item. -->
