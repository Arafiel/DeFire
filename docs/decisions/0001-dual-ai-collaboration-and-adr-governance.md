# ADR-0001: Dual-AI Collaboration (`AGENTS.md`) & Cold-Start Governance

- **Status:** Accepted
- **Date:** 2026-12-31
- **Author:** Gemini Pro (with user)
- **Scope:** Architecture

## Context
DeFire will be co-developed over months and years by **Gemini Pro** and **Claude Pro** across fresh agent sessions. Without a shared canonical instruction set, cold-start briefing, and immutable decision log, alternating models drift on conventions, reverse prior choices, or make silent assumptions about personal financial rules.

## Decision Drivers
- Both Gemini Pro (Antigravity / Gemini CLI / Gemini Code Assist) and Claude Pro (Claude Code / Claude Desktop) must discover and obey the exact same rules.
- Every new agent instance must be able to start cold without backtracking or inventing bad financial assumptions.
- All significant design and modeling decisions must be logged permanently.

## Considered Options
1. **Single canonical `AGENTS.md` + thin `CLAUDE.md` / `GEMINI.md` pointers + `docs/CURRENT_STATE.md`, `docs/ASSUMPTIONS.md`, `docs/SESSION_LOG.md`, and MADR decision records.**
2. Maintain separate full instruction files in `CLAUDE.md` and `GEMINI.md`.
3. Rely purely on Git commit messages and README files.

## Decision
Adopt **Option 1**:
- `AGENTS.md` at repo root is the single source of truth for engineering invariants and session protocol.
- `CLAUDE.md`, `GEMINI.md`, and `.gemini/styleguide.md` are thin entrypoints that point directly to `AGENTS.md` without duplicating policies.
- `docs/CURRENT_STATE.md` serves as the mandatory Step-1 cold-start briefing listing settled decisions, anti-assumption guardrails, built status, and concrete next tasks.
- `docs/ASSUMPTIONS.md` separates confirmed user requirements from configurable modeling defaults/placeholders.
- `docs/decisions/` stores numbered ADRs; `docs/SESSION_LOG.md` records every session handoff.

## Consequences
### Positive
- Zero policy drift between Gemini and Claude.
- Any new agent instance gets complete architectural and financial-guardrail context in seconds.
- Transparent audit trail of *why* every choice was made.

### Negative / Trade-offs
- Requires ~2 minutes of discipline at the end of each session to update `docs/CURRENT_STATE.md`, `docs/SESSION_LOG.md`, and any new ADRs.

## Do Not Revisit Unless...
A unified industry standard replaces `CLAUDE.md` / `GEMINI.md` discovery filenames, or the user explicitly asks to simplify the documentation structure.
