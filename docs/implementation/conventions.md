# Conventions

## Simplicity first (owner's rule)

Quality means clear and small, not clever and big. If 100 lines do the job, don't write 1,000.

- **Write the simplest code that meets the acceptance criteria.** No speculative features, options or "future-proofing" (YAGNI).
- **No abstraction until it's needed twice.** No base classes, factories, generic repositories, DI containers or wrapper layers "just in case". Three similar lines beat a premature helper.
- **Prefer plain functions and plain data.** Classes only when they clearly hold state.
- **Small units:** functions do one thing and are usually under about 40 lines; files are usually under about 300 lines. Split by feature, not by technical layer.
- **Use the platform:** SQL, Postgres features, the standard library and existing dependencies before writing your own or adding a package.
- **Delete before you add.** Remove dead code, unused exports and commented-out code in the code you touch.
- **Names over comments.** Comment *why*, never *what*.
- **Before committing, re-read your diff and ask "can this be smaller?"** If yes, make it smaller.
- Reviewers (human or agent) should reject a PR whose size or abstraction isn't justified by the task.

## Code

- TypeScript `strict: true`, `noUncheckedIndexedAccess: true`. No `any` without a comment explaining why.
- ESM everywhere. Node 24.
- Formatting: Prettier defaults (2 spaces, double quotes, trailing commas). ESLint flat config with `typescript-eslint` recommended, `react-hooks`, and `import` ordering. Lint must pass with zero warnings in CI.
- **Names:**
  - files `kebab-case.ts`
  - React components `PascalCase.tsx`
  - DB columns `snake_case`
  - TypeScript `camelCase`
  
  Drizzle maps between them.
- Keep business rules pure and in services. Route handlers do: parse → authorise → call service → respond.
- **Errors:** throw typed `AppError(status, code, detail)`; the error middleware converts it to problem+json. Never swallow errors silently.
- **Dates:** store UTC (`timestamptz`); convert in the UI with the institute timezone (`Intl` / `date-fns-tz`).
- **Money:** integer minor units and a currency. Format with `Intl.NumberFormat`.
- **i18n:** no hard-coded user-facing strings in components. Keys look like `batches.create.title`.
- **Accessibility:** semantic HTML, labels on inputs, keyboard reachable, colour contrast AA.
- **Dependencies:** prefer well-maintained, small libraries. Adding one that affects architecture (state management, ORM, UI kit) needs an ADR. Check the licence (MIT, Apache-2.0, BSD, ISC are fine).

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

## Migrations

- Change the Drizzle schema → `pnpm db:generate` → review the SQL → commit both.
- Migrations are forward-only. To undo, write a new migration.
- Destructive changes (dropping a column or table) take two steps across releases: stop using it, then drop it.

## ADRs

- `docs/decisions/NNNN-title.md`, numbered sequentially, using the template in `docs/decisions/README.md`.
- Status: `proposed` → `accepted` → `superseded by NNNN`.

## Context files

See AGENTS.md section 1. Update `context/` in the same PR as the work, or in a `chore(context)` commit right after.
