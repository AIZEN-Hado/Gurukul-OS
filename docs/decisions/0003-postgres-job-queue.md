# 0003. pg-boss on Postgres for background jobs

- Status: superseded by 0012 (2026-12-02)
- Date: 2026-12-01

## Context
AI drafts, emails, analytics rollups, dataset snapshots and scheduled reports need retries and scheduling. The budget rules out extra paid services.

## Decision
- Use pg-boss (a job queue on Postgres tables in schema `pgboss`).
- The worker runs inside the API process in v1 (`WORKER_ENABLED`), with a separate entry point ready for splitting.

## Consequences
- No Redis to run or pay for. Jobs are transactional with app data when needed.
- Throughput is limited by Postgres, far above pilot needs. Revisit above about 50 jobs per second sustained.
- Use the pooled connection for app queries. pg-boss needs a session-mode or direct connection (`DIRECT_DATABASE_URL`) because it uses LISTEN/NOTIFY and advisory locks; verify at implementation time.

## Alternatives considered
- BullMQ + Redis: an extra service and cost.
- Cloud queues: vendor lock-in and cost.
