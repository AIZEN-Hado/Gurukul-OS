# Conventions

## Simplicity first (owner's rule)

Quality means clear and small, not clever and big. If 100 lines do the job, don't write 1,000.

- **Write the simplest code that meets the acceptance criteria.** No speculative features, options or "future-proofing" (YAGNI).
- **No abstraction until it's needed twice.** No base classes, factories, generic repositories, DI containers or wrapper layers "just in case". Three similar lines beat a premature helper.
- **Prefer plain functions and plain data.** Classes only when they clearly hold state.
- **Small units:** functions do one thing and are usually under about 40 lines; files are usually under about 300 lines. Split by feature, not by technical layer.
- **Use the platform:** Convex indexes, search indexes, the scheduler and the template's components, the standard library and existing dependencies before writing your own or adding a package.
- **Delete before you add.** Remove dead code, unused exports and commented-out code in the code you touch.
- **Names over comments.** Comment *why*, never *what*.
- **Before committing, re-read your diff and ask "can this be smaller?"** If yes, make it smaller.
- Reviewers (human or agent) should reject a PR whose size or abstraction isn't justified by the task.

## Code

- TypeScript `strict: true`. No `any` without a comment explaining why.
- ESM everywhere. Node 24.
- **Formatting:** `.prettierrc` (2 spaces, double quotes, trailing commas) for new and rewritten files. Some template files use tabs and single quotes; keep a file's existing style for small edits and never reformat files you aren't changing.
- **Names:**
  - Svelte components `PascalCase.svelte`
  - other files `camelCase.ts`, as in the template (`auth.constants.ts`, `requireSignIn.svelte.ts`)
  - Convex tables and fields `camelCase` (`batchEducators`, `instituteId`); indexes `by_<fields>`
  - routes are lowercase folders under `src/routes/`
- **Svelte 5 runes** (`$state`, `$derived`, `$props`, `$effect`). Data comes from `useQuery` / `useMutation` (`convex-svelte`); don't copy query results into stores.
- **UI:** build from `src/lib/ui` and `src/lib/primitives/ui`; colours only from `src/themes/palette.css`; component styling in `<style lang="postcss">` with `@reference 'src/app.css';` and `@apply`, not long class lists in markup. AGENTS.md section 5 has the full rules.
- **Convex functions are thin:** declare `args`, call the access guard, call a rule from `src/convex/model/<area>/`, write, return. Business rules are plain functions with unit tests next to them.
- **Errors:** throw `ConvexError` with a user-safe message. Never swallow errors silently.
- **Dates:** store UTC milliseconds (or `YYYY-MM-DD` for plain dates); format in the UI with the institute timezone through `Intl`.
- **Money:** integer minor units and a currency. Format with `Intl.NumberFormat`.
- **i18n:** no hard-coded user-facing strings in components. Use `src/lib/i18n/` keys like `batches.create.title`.
- **Accessibility:** semantic HTML, labels on inputs, keyboard reachable, colour contrast AA. Bits UI primitives handle focus and ARIA for dialogs, menus and selects.
- **Dependencies:** prefer what the template already has. Adding one that affects architecture (state management, UI kit, i18n library, a Convex component) needs an ADR. Check the licence (MIT, Apache-2.0, BSD, ISC are fine).

## Git

- **Branches:** `t/<task-id>-<short-slug>`, e.g. `t/T-104-student-enrolment`. Context-only changes may go on `main` (see AGENTS.md rule 10).
- **Commits:** Conventional Commits.
  - Types: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, `ci`, `perf`, `build`.
  - Scope is the area, e.g. `feat(attendance): bulk mark endpoint`.
  - Reference the task in the body: `Task: T-108`.
- **PRs:** squash-merge. The title follows the commit convention. The body uses `.github/pull_request_template.md`:
  - what and why
  - task id
  - tests run
  - screenshots for UI
  - context files updated
  - owner actions needed
- Agents may merge their own PR when CI is green, unless the task says "owner review" or the change touches auth, RBAC, consent, payments or the AI publishing path. For those, request the owner's review in HANDOFF and OPEN_QUESTIONS.
- **No AI attribution.** Commits are authored as the owner (`AIZEN-Hado`). Don't add `Co-Authored-By`, `Claude-Session`, "Generated with …" or similar AI trailers to commits or PR descriptions.
- Never force-push `main`. Never commit `.env`, dumps, real student data or keys.

## Schema changes

- Edit `src/convex/schema.ts`. `npx convex dev` pushes it to your dev deployment and refuses a change that existing data doesn't fit.
- On a deployment with real data, change shape in steps: **widen** (add the new field as optional), **migrate** existing documents with `@convex-dev/migrations` (`src/convex/migrations.ts`), then **narrow** (make it required, remove the old field) in a later release.
- Removing a table or field takes two releases: stop using it, then remove it.
- Take a backup (`npx convex export`) before migrating a deployment that holds real data.

## ADRs

- `docs/decisions/NNNN-title.md`, numbered sequentially, using the template in `docs/decisions/README.md`.
- Status: `proposed` → `accepted` → `superseded by NNNN`.

## Context files

See AGENTS.md section 1. Update `context/` in the same PR as the work, or in a `chore(context)` commit right after.
