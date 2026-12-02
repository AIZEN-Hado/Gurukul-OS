# 0013. Institutes and roles are GurukulOS tables, not Better Auth organizations

- Status: accepted
- Date: 2026-12-02
- Deciders: claude (T-015), following the recommendation in ADR-0012

## Context
- The template ships Better Auth's `organization` plugin behind a flag (`organizations`, off). It could stand in for institutes.
- GurukulOS needs six roles (owner, admin, educator, assistant, student, parent), batch-scoped access for educators and students, guardian links for parents, and a consent gate for minors.
- When `organizations` is on, the template's `user.onCreate` trigger gives every new user a "Personal Organization", students and minors included. A minor must not be able to create an institute (F-02).
- Better Auth organization invitations are email-only. Many GurukulOS users sign in by phone and have only a placeholder email.

## Decision
- Institutes, memberships and invites are GurukulOS tables in `src/convex/schema.ts`: `institutes`, `memberships` (`instituteId`, `userId`, `role`, `status`; one row per role), `invites`.
- The template's `organizations` flag stays off.
- One access guard (`src/convex/model/access.ts`) reads `memberships` and a typed role policy table.
- Invites are links (a random token, stored hashed) that can be shared on WhatsApp; email is optional.

## Consequences
- The template's organization UI (switcher, members page) isn't used. GurukulOS builds its own institute pages.
- Roles, batch scoping and the consent gate live in one place and are tested with `convex-test`.
- If organizations are ever turned on for another reason, the personal-organization trigger must be changed first.

## Alternatives considered
- **Better Auth organizations with custom roles:** less code for members and invites, but email-only invitations, the personal-organization trigger, and batch scoping would still need GurukulOS tables.
