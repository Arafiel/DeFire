# ADR-0003: Local-First SQLite/Drizzle Storage & Portable Docker Hosting

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Storage | Hosting

## Context
DeFire is primarily for local personal use on a **Mac Mini**, with a long-term option to host on **Google Cloud** (e.g., Cloud Run) or keep running locally on the Mac Mini. Personal financial data is highly sensitive and should not be locked into a proprietary cloud database from day one.

## Decision Drivers
- Zero cloud subscription or vendor lock-in for local personal use.
- Trivial single-file encrypted backups on Mac Mini (Time Machine / restic / local disk).
- Clean portability to Google Cloud Run (stateless HTTP container + managed DB or replicated SQLite).
- Zero native C++ compilation headaches across Apple Silicon macOS and Linux Docker containers.

## Considered Options
1. **SQLite via `@libsql/client` (`file:./data/defire.db`) + Drizzle ORM behind a repository layer, packaged with multi-stage Docker & Docker Compose.**
2. Firestore / Firebase only (locks into GCP; awkward for offline Mac Mini local use).
3. Local PostgreSQL container required from day one (heavier local backup/ops for single-household personal tool).

## Decision
Adopt **Option 1**:
- Use **Drizzle ORM** with **SQLite** via `@libsql/client` pointed at a local file (`DEFIRE_DB_URL=file:./data/defire.db`). `@libsql/client` ships prebuilt binaries for macOS ARM64 and Linux x64/ARM64 without `node-gyp` native compilation failures, and also supports remote libSQL URLs if ever needed.
- Isolate all persistence calls inside `packages/db` repository functions so migrating to PostgreSQL (Drizzle `pg` + Google Cloud SQL) or Litestream → GCS requires changes only inside `packages/db`.
- Ship a multi-stage `Dockerfile` (Next.js `output: 'standalone'`, listens on `$PORT`) and `docker-compose.yml` for one-command local Mac Mini deployment and Cloud Run compatibility.

## Consequences
### Positive
- Runs locally with zero external infrastructure (`pnpm dev` or `docker compose up`).
- Entire financial state is one local file (`./data/defire.db`, gitignored) that is easy to back up and inspect.
- Ready for Google Cloud Run deployment later without rewriting the app or engine.

### Negative / Trade-offs
- SQLite is single-writer; completely fine for a single-household tool, and Drizzle schema discipline must stay portable (avoid SQLite-only extensions outside `packages/db`).

## Do Not Revisit Unless...
Multi-user concurrent cloud deployment on Google Cloud Run requires switching the Drizzle dialect to PostgreSQL (Cloud SQL), in which case record a follow-up ADR while preserving the `packages/db` repository interface.
