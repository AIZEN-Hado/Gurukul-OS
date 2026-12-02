# 0002. The browser never touches the database

- Status: superseded by 0012 (2026-12-02)
- Date: 2026-12-01

## Context
- Supabase allows browsers to query tables directly through its Data API, with Row Level Security policies as the guard.
- Multi-tenant authorization with roles, batch scoping, parent links and consent gates is complex. Expressing it in SQL policies and in app code would duplicate logic and invite drift.

## Decision
- App tables live in Postgres schema `app`, which is not exposed through the Data API.
- RLS is enabled with no policies (deny by default).
- The web app uses Supabase only for Auth, and calls our API for everything else. The API connects with a server role and enforces authorization in TypeScript, under test.

## Consequences
- One authorization implementation, fully tested, including cross-tenant tests.
- No realtime subscriptions from Supabase in v1 (use polling or refetch). Revisit if live features need them.
- If the Data API is ever enabled, policies must be written first, with a new ADR.

## Alternatives considered
- Supabase client queries with RLS policies: faster to start, harder to keep correct for this permission model.
