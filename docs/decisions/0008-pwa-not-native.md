# 0008. Progressive Web App instead of native apps

- Status: accepted
- Date: 2026-12-01

## Context
- Users are mostly on Android phones; educators also use laptops.
- A solo founder can't maintain web, Android and iOS codebases, and app-store review slows iteration.

## Decision
- One React PWA: installable, phone-first layouts, a service worker for asset caching (offline features in Phase 5).
- Web push notifications may be added later.

## Consequences
- One codebase, instant deploys.
- iOS PWA limits (push, background sync) are acceptable for v1.
- Revisit if institutes demand Play Store presence. A Trusted Web Activity wrapper is the cheap path.
