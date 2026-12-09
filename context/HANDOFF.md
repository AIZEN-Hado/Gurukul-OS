# HANDOFF: note to the next session

_Overwrite this file at the end of every session. Keep the headings._

## Session

- Date: 2026-12-09
- Agent: claude (Claude Code, cloud session)
- Branch: `feat/bold-identity-redesign` (PR #6, squash-merged to `main` once CI is green)

## What I did

- Owner asked for a bold new identity on every page. Wrote ADR-0015 (supersedes ADR-0014) and built it: board-green app bar and institute menu, white sheets on chalk-paper grey, marigold accent, Anek Latin headings via `@fontsource-variable/anek-latin`, a new brand mark (`static/icon.svg`, `src/lib/gurukul/Brand.svelte`).
- Plain HTML inside `main` is styled centrally in `src/app.css` (`@layer components`, `@scope (main) to ([data-designed])`). Pages and components with their own design put `data-designed` on their root.
- Redesigned the landing, sign-in frame (`src/routes/(auth)/+layout.svelte`), home, institute overview, timetable, attendance, batches, tests and test taking, homework marking, doubts and inbox, fees, receipt, parent report and joining pages. Details are now short phrases in `<small>`, statuses are `<Pill>`s.
- Institute menu (`src/routes/i/[instituteId]/+layout.svelte`): groups Classes / Teaching or Learning / Money / Institute, filtered by role; a column on desktop and a sideways strip on phones. This replaces the bottom-tab idea from the last handoff; the owner can still ask for tabs.
- Added `clock()` to `src/lib/gurukul/format.ts`.
- Marked T-026 to T-031 done.

## Where I stopped

PR #6 is open with green local checks. Staging is not redeployed with the new look.

## Exact next step

1. Owner reviews PR #6 and deploys staging (`pnpm dlx vercel@68.6.0 deploy --prod` from `main`, with approval).
2. Open the redesigned pages on staging against real data at 360 px (especially attendance, test taking, fees tables) and print a receipt.
3. Then T-021 (i18n): Anek has a Devanagari sibling (`@fontsource-variable/anek-devanagari`) for Hindi headings.

## How to deploy again

Deploys are manual; nothing deploys on push. From an up-to-date `main`, with the owner's approval:

```sh
pnpm dlx vercel@68.6.0 deploy --prod
```

The build runs `npx convex deploy`, so this also updates the production backend.

## Commands to verify

```sh
pnpm check && npx tsc -p src/convex --noEmit && pnpm test && pnpm build
```

## Gotchas

- The repo is **public**. Never commit `.env.local` or any key.
- New page with its own CSS? Put `data-designed` on its root, or the plain-HTML register styles add borders, sheets and underlines to elements it only half-styles.
- The register uses CSS `@scope`; browsers older than Chrome 118 / Safari 17.4 / Firefox 128 show plain pages unstyled but working.
- `@icons-pack/svelte-simple-icons` needs Node 24; `pnpm install` fails on Node 22.
- Don't build any student-facing AI (ADR-0010). No AI trailers in commits or PRs.
