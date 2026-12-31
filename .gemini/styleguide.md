# DeFire Gemini Style & Architecture Guide

Follow [AGENTS.md](../AGENTS.md) as the single source of truth.

## Quick Review Checklist
- Monetary amounts MUST use `Cents` (integer minor units), never floating-point dollar values.
- Pure financial modeling logic belongs exclusively in `packages/engine` with deterministic unit tests.
- `packages/domain` has zero I/O or framework dependencies.
- Never commit personal financial data, credentials, `.env.local`, or SQLite `.db` files.
- Any architectural, schema, modeling assumption, or MCP contract change MUST include a new ADR in `docs/decisions/` and an entry in `docs/SESSION_LOG.md`.
