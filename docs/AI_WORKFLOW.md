# Gemini Pro ↔ Claude Pro Collaboration Workflow

DeFire is intentionally structured so **Gemini Pro** and **Claude Pro** can alternate on features, architecture reviews, debugging, and financial queries without losing context or drifting on conventions.

## 1. How Both Agents Stay in Sync

| File | Purpose | Who Reads It |
| --- | --- | --- |
| [`AGENTS.md`](../AGENTS.md) | Canonical rules, invariants, repo map, commands | Both (via direct load or pointer) |
| [`CLAUDE.md`](../CLAUDE.md) | Thin Claude Code / Claude Pro pointer | Claude |
| [`GEMINI.md`](../GEMINI.md) | Thin Gemini CLI / Antigravity / Gemini Pro pointer | Gemini |
| [`.gemini/styleguide.md`](../.gemini/styleguide.md) | Gemini review rules pointer | Gemini |
| [`.claude/settings.json`](../.claude/settings.json) | Safe file-access guardrails for secrets/DB | Claude |
| [`docs/decisions/README.md`](decisions/README.md) | Index of every Architecture Decision Record (ADR) | Both |
| [`docs/SESSION_LOG.md`](SESSION_LOG.md) | Chronological session-by-session handoff log | Both |
| [`docs/ROADMAP.md`](ROADMAP.md) | Shared milestone & task backlog | Both |

**Golden Rule:** Never duplicate architecture or coding policies in `CLAUDE.md` or `GEMINI.md`. Put the policy in `AGENTS.md` (or an ADR in `docs/decisions/`) and keep tool-specific files minimal.

---

## 2. Standard Handoff Loop

When switching from Gemini to Claude (or vice versa):

1. **Start of Session:** Tell the agent *"Follow AGENTS.md and check docs/SESSION_LOG.md for the latest handoff."*
2. **Scoped Work:** Keep each session focused on a clear slice (e.g., *"Implement multi-state capital gains rules in `packages/engine`"* or *"Build the ACA MAGI Explorer chart in `apps/web`"*).
3. **Log Decisions:** If you choose a formula, tax assumption, schema table, or library, add an ADR (`docs/decisions/NNNN-*.md`) and update `docs/decisions/README.md`.
4. **Verify Before Handoff:** Run `pnpm typecheck && pnpm test && pnpm build`.
5. **Write Handoff Entry:** Append a short structured note to `docs/SESSION_LOG.md` with:
   - Agent name (`Gemini Pro` or `Claude Pro`)
   - What changed
   - ADRs added/updated
   - Exact verification output
   - Suggested next task + any caveats/gotchas

---

## 3. Dividing Strengths Between Gemini Pro & Claude Pro

You can use either model for any task, or pair them complementarily:
- **Cross-reviewing financial math:** Have one model implement a tax/ACA/withdrawal module in `packages/engine` and ask the other to audit edge cases and write adversarial unit tests.
- **ADR review:** Before finalizing major domain assumptions (e.g., ACA subsidy cliff modeling or Roth conversion ladder ordering), ask the other model to critique the proposed ADR.
- **Using DeFire via MCP:** Once your local database has your accounts and scenarios, both Claude Desktop/Code and Gemini CLI/Antigravity can query the same `defire` MCP server to answer questions like:
  - *"If we move from California to Washington at age 43 and pay off the mortgage first, how much ACA subsidy do we gain?"*
  - *"Compare retiring at 42 vs. 44 with a $10k/yr travel budget for the first 10 years."*

---

## 4. Connecting the Local DeFire MCP Server

First build the workspace and seed (or populate) your local SQLite database:

```bash
pnpm build
pnpm db:seed
```

### Claude Code / Workspace `.mcp.json`
The repository already includes [`.mcp.json`](../.mcp.json) configured for stdio transport.

### Claude Desktop (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "defire": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/DeFire/packages/mcp-server/dist/index.js"],
      "env": {
        "DEFIRE_DB_PATH": "/ABSOLUTE/PATH/TO/DeFire/data/defire.db"
      }
    }
  }
}
```

### Gemini CLI (`~/.gemini/settings.json` or `.gemini/settings.json`)
```json
{
  "mcpServers": {
    "defire": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/DeFire/packages/mcp-server/dist/index.js"],
      "env": {
        "DEFIRE_DB_PATH": "/ABSOLUTE/PATH/TO/DeFire/data/defire.db"
      }
    }
  }
}
```

### Integrating Monarch Money MCP (Upstream Data Source)
DeFire is designed to both **expose** an MCP server (`packages/mcp-server`) for AI Q&A and optionally **consume** account snapshots from a Monarch Money MCP server (or CSV export / Plaid) via `packages/ingestion`. See [ADR-0005](decisions/0005-multi-source-data-ingestion-strategy.md).
