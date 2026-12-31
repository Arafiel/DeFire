# Claude Instructions — DeFire

This repository is co-developed by **Claude Pro** and **Gemini Pro**.

**Read and follow [AGENTS.md](AGENTS.md) as the single source of truth.**

## Required Startup Context
Before making changes or proposing architectural edits, always read in order:
1. [AGENTS.md](AGENTS.md) — engineering invariants, layering rules, and session protocol
2. [docs/CURRENT_STATE.md](docs/CURRENT_STATE.md) — cold-start briefing (settled decisions — do not backtrack — plus built status & next tasks)
3. [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md) — confirmed user requirements vs. modeling placeholders
4. [docs/SESSION_LOG.md](docs/SESSION_LOG.md) — latest handoff notes from the prior session (Gemini or Claude)
5. [docs/decisions/README.md](docs/decisions/README.md) — active Architecture Decision Records (ADRs)
6. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/DOMAIN_MODEL.md](docs/DOMAIN_MODEL.md) — when touching engine, schema, or MCP code

## Claude-Specific Notes
- **MCP Integration**: The DeFire MCP server lives in `packages/mcp-server` and can be connected to Claude Desktop or Claude Code via stdio (`pnpm mcp:start`). Never bypass `packages/engine` to do financial math in prose—always invoke the MCP tools or engine functions.
- **Decision Logging**: Tag ADR author fields as `Claude Pro (with user)` and append every completed session to `docs/SESSION_LOG.md`.
- **Policy Sync**: Do not add standalone rules here that conflict with or duplicate `AGENTS.md`. If a project-wide convention changes, update `AGENTS.md` and log an ADR if architectural.
