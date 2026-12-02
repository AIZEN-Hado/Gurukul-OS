# 0001. TypeScript pnpm monorepo: React + Vite, Hono, Drizzle

- Status: superseded by 0012 (2026-12-02)
- Date: 2026-12-01
- Deciders: owner, claude

## Context
- A solo founder builds with several AI agents and wants one stack that every agent handles well.
- The previous project (classlyai) used React/Vite, Express and Postgres in JavaScript, and suffered from untyped boundaries.
- Budget: under $30 a month.

## Decision
- A TypeScript pnpm workspace: `apps/web` (React + Vite PWA), `apps/api` (Hono on Node 24), `packages/shared` (zod schemas and types), `packages/db` (Drizzle + SQL migrations), `packages/ai`.
- Python only in `ml/` for offline training.

## Consequences
- One language and shared types end to end; OpenAPI generated from zod.
- Hono's test client makes API tests fast without a running server.
- No SSR, which is fine for an authenticated app. A public marketing site, if needed, can be a separate static page.

## Alternatives considered
- **Next.js:** heavier hosting needs and SSR complexity, not needed.
- **Express:** familiar, but weaker typing and validation story.
- **Prisma:** heavier runtime, less control over SQL.
- **Python/FastAPI backend:** two languages for one person.
