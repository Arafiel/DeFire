# ADR-0002: End-to-End TypeScript Monorepo Architecture (`pnpm` Workspaces)

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Architecture

## Context
DeFire spans a rich interactive web UI, a deterministic financial simulation engine, a local database layer, multi-source data ingestion adapters, and a Model Context Protocol (MCP) server for AI queries. Both Gemini Pro and Claude Pro need to make cross-cutting changes safely without language-boundary serialization bugs.

## Decision Drivers
- Single language and shared runtime validation (`Zod`) across UI, simulation engine, persistence, ingestion, and MCP server.
- Strict separation between pure financial math and I/O frameworks.
- Easy local execution on macOS (Mac Mini) and fast container builds for Google Cloud Run.

## Considered Options
1. **End-to-end TypeScript `pnpm` monorepo** (`packages/domain`, `packages/engine`, `packages/db`, `packages/ingestion`, `packages/mcp-server`, `apps/web` with Next.js + Vitest).
2. Python FastAPI backend + TypeScript React frontend.
3. Single monolithic Next.js app without separated workspace packages.

## Decision
Adopt **Option 1**: an end-to-end TypeScript `pnpm` workspace monorepo with strict unidirectional dependencies:
- `@defire/domain` (zero deps except Zod)
- `@defire/engine` (depends only on `@defire/domain`)
- `@defire/ingestion` (depends on `@defire/domain`)
- `@defire/db` (depends on `@defire/domain`)
- `@defire/mcp-server` (depends on `@defire/domain`, `@defire/engine`, `@defire/db`)
- `apps/web` (Next.js App Router UI + API routes)

## Consequences
### Positive
- Exact same TypeScript types and Zod schemas govern UI forms, DB rows, engine inputs, and MCP tool JSON schemas.
- `packages/engine` runs instantaneously under Vitest with zero browser or DB overhead.
- Both Gemini Pro and Claude Pro excel at strict TypeScript monorepos.

### Negative / Trade-offs
- Heavy numerical libraries from Python (`numpy`/`scipy`) are not directly available; seeded Monte Carlo and financial math will be implemented cleanly in pure TypeScript (fast enough in V8 for 10,000+ iterations in milliseconds).

## Do Not Revisit Unless...
The user explicitly requests adding a Python analytical sidecar for specialized statistical modeling (and even then, `@defire/domain` contracts remain canonical).
