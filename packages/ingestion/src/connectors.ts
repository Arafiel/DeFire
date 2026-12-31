import {
  AccountSchema,
  dollarsToCents,
  inferTaxBucket,
  type Account,
  type AccountType,
  type DataConnector,
  type DataConnectorConfig,
  type NormalizedImportPayload,
} from "@defire/domain";

function mapExternalTypeToAccountType(rawType: string): AccountType {
  const s = rawType.toLowerCase();
  if (s.includes("roth") && s.includes("401")) return "roth_401k";
  if (s.includes("roth")) return "roth_ira";
  if (s.includes("401k") || s.includes("401(k)")) return "traditional_401k";
  if (s.includes("403b") || s.includes("403(b)")) return "403b";
  if (s.includes("457")) return "457b";
  if (s.includes("ira")) return "traditional_ira";
  if (s.includes("hsa")) return "hsa";
  if (s.includes("529")) return "529";
  if (s.includes("brokerage") || s.includes("investment") || s.includes("taxable")) {
    return "taxable_brokerage";
  }
  if (s.includes("mortgage")) return "mortgage";
  if (s.includes("real estate") || s.includes("home") || s.includes("property")) {
    return "real_estate";
  }
  if (s.includes("checking")) return "checking";
  if (s.includes("savings") || s.includes("hysa")) return "hysa";
  if (s.includes("cd")) return "cd";
  if (s.includes("money market")) return "money_market";
  if (s.includes("loan") || s.includes("debt") || s.includes("credit")) return "other_debt";
  return "taxable_brokerage";
}

/**
 * Parses CSV account balance exports (e.g., Monarch Money account exports or brokerage CSVs).
 * Expected header columns (case-insensitive): name/account, institution, type, balance, cost_basis (optional).
 */
export function parseAccountsCsv(csvText: string, householdId: string): NormalizedImportPayload {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const now = new Date().toISOString();
  if (lines.length < 2) {
    return {
      source: "csv_export",
      importedAt: now,
      accounts: [],
      snapshots: [],
      warnings: ["CSV input contained no data rows."],
    };
  }

function splitCsvLine(line: string): string[] {
  const cols: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      cols.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

  const headers = splitCsvLine(lines[0]!).map((h) => h.toLowerCase());
  const idxName = headers.findIndex((h) => h === "name" || h === "account" || h === "account name");
  const idxInst = headers.findIndex((h) => h === "institution" || h === "provider");
  const idxType = headers.findIndex((h) => h === "type" || h === "subtype" || h === "account type");
  const idxBal = headers.findIndex((h) => h === "balance" || h === "current balance" || h === "value");
  const idxBasis = headers.findIndex((h) => h === "cost_basis" || h === "cost basis");

  const accounts: Account[] = [];
  const warnings: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]!);
    const name = idxName >= 0 ? cols[idxName] : "";
    const rawBal = idxBal >= 0 ? cols[idxBal] : "";
    if (!name || !rawBal) {
      warnings.push(`Skipped row ${i + 1}: missing account name or balance.`);
      continue;
    }

    const parsedDollars = Number(rawBal.replace(/[$,]/g, ""));
    if (!Number.isFinite(parsedDollars)) {
      warnings.push(`Skipped row ${i + 1} (${name}): invalid numeric balance "${rawBal}".`);
      continue;
    }

    const rawType = idxType >= 0 ? cols[idxType] ?? "" : "";
    const type = mapExternalTypeToAccountType(`${name} ${rawType}`);
    const taxBucket = inferTaxBucket(type);

    const rawBasis = idxBasis >= 0 ? cols[idxBasis] : undefined;
    const parsedBasis = rawBasis ? Number(rawBasis.replace(/[$,]/g, "")) : undefined;

    const account = AccountSchema.parse({
      id: `csv-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${i}`,
      householdId,
      name,
      institution: idxInst >= 0 ? cols[idxInst] ?? "" : "",
      owner: "joint",
      type,
      taxBucket,
      balanceCents: dollarsToCents(Math.abs(parsedDollars)),
      costBasisCents:
        parsedBasis != null && Number.isFinite(parsedBasis)
          ? dollarsToCents(Math.abs(parsedBasis))
          : undefined,
      externalSource: "csv_export",
      externalAccountId: `csv:${name}`,
      lastSyncedAt: now,
    });

    accounts.push(account);
  }

  return {
    source: "csv_export",
    importedAt: now,
    accounts,
    snapshots: accounts.map((a) => ({
      id: `snap-${a.id}-${now.slice(0, 10)}`,
      accountId: a.id,
      asOfDate: now.slice(0, 10),
      balanceCents: a.balanceCents,
      costBasisCents: a.costBasisCents,
      source: "csv_export",
    })),
    warnings,
  };
}

export class CsvExportConnector implements DataConnector {
  readonly id = "csv_export" as const;
  readonly displayName = "CSV / Tool Export Importer";
  readonly description =
    "Imports normalized account balances from Monarch Money CSV exports or brokerage spreadsheets.";

  isConfigured(): boolean {
    return true;
  }

  async importData(config: DataConnectorConfig): Promise<NormalizedImportPayload> {
    const csvText = typeof config.options?.csvText === "string" ? config.options.csvText : "";
    return parseAccountsCsv(csvText, config.householdId);
  }
}

export class ManualConnector implements DataConnector {
  readonly id = "manual" as const;
  readonly displayName = "Manual Entry / JSON Snapshot";
  readonly description = "Directly validates and imports user-entered accounts and balances.";

  isConfigured(): boolean {
    return true;
  }

  async importData(config: DataConnectorConfig): Promise<NormalizedImportPayload> {
    const rawAccounts = Array.isArray(config.options?.accounts) ? config.options.accounts : [];
    const accounts = rawAccounts.map((item) =>
      AccountSchema.parse({ ...(item as Record<string, unknown>), householdId: config.householdId }),
    );
    const now = new Date().toISOString();
    return {
      source: "manual",
      importedAt: now,
      accounts,
      snapshots: [],
      warnings: [],
    };
  }
}

export interface MonarchMcpAccountRaw {
  id: string;
  displayName: string;
  institutionName?: string;
  typeName?: string;
  subtypeName?: string;
  currentBalance: number;
}

/**
 * Normalizer & adapter bridge for Monarch Money MCP servers.
 * Phase 1 wires live MCP client transport using MONARCH_MCP_URL / stdio command config.
 */
export class MonarchMcpConnector implements DataConnector {
  readonly id = "monarch_mcp" as const;
  readonly displayName = "Monarch Money MCP Bridge";
  readonly description =
    "Syncs account balances from a configured Monarch Money MCP server while preserving DeFire tax-bucket & cost-basis metadata.";

  isConfigured(): boolean {
    return Boolean(process.env.MONARCH_MCP_URL);
  }

  normalizeMonarchAccounts(
    rawAccounts: MonarchMcpAccountRaw[],
    householdId: string,
  ): NormalizedImportPayload {
    const now = new Date().toISOString();
    const accounts = rawAccounts.map((raw) => {
      const type = mapExternalTypeToAccountType(
        `${raw.displayName} ${raw.typeName ?? ""} ${raw.subtypeName ?? ""}`,
      );
      return AccountSchema.parse({
        id: `monarch-${raw.id}`,
        householdId,
        name: raw.displayName,
        institution: raw.institutionName ?? "Monarch",
        owner: "joint",
        type,
        taxBucket: inferTaxBucket(type),
        balanceCents: dollarsToCents(Math.abs(raw.currentBalance)),
        externalSource: "monarch_mcp",
        externalAccountId: raw.id,
        lastSyncedAt: now,
      });
    });

    return {
      source: "monarch_mcp",
      importedAt: now,
      accounts,
      snapshots: accounts.map((a) => ({
        id: `snap-${a.id}-${now.slice(0, 10)}`,
        accountId: a.id,
        asOfDate: now.slice(0, 10),
        balanceCents: a.balanceCents,
        source: "monarch_mcp",
      })),
      warnings: [],
    };
  }

  async importData(config: DataConnectorConfig): Promise<NormalizedImportPayload> {
    if (Array.isArray(config.options?.rawAccounts)) {
      return this.normalizeMonarchAccounts(
        config.options.rawAccounts as MonarchMcpAccountRaw[],
        config.householdId,
      );
    }
    if (!this.isConfigured()) {
      throw new Error(
        "Monarch MCP connector is not configured. Set MONARCH_MCP_URL in .env.local or pass Monarch account payload.",
      );
    }
    throw new Error(
      "Live Monarch MCP transport is scheduled for Phase 1. Use Monarch CSV export or pass normalized MCP output in the interim.",
    );
  }
}

/**
 * Optional Plaid connector (usable on Sandbox / Limited Production free tiers).
 */
export class PlaidConnector implements DataConnector {
  readonly id = "plaid" as const;
  readonly displayName = "Plaid (Free / Limited Production Tier)";
  readonly description =
    "Optional direct bank/brokerage sync via Plaid when PLAID_CLIENT_ID and PLAID_SECRET are configured.";

  isConfigured(): boolean {
    return Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET);
  }

  async importData(): Promise<NormalizedImportPayload> {
    if (!this.isConfigured()) {
      throw new Error(
        "Plaid is not configured. Set PLAID_CLIENT_ID and PLAID_SECRET in .env.local, or use Monarch MCP / CSV Export / Manual Entry.",
      );
    }
    throw new Error("Plaid Link token exchange & balance sync is scheduled for Phase 1.");
  }
}

export function createDefaultConnectorRegistry(): DataConnector[] {
  return [
    new ManualConnector(),
    new CsvExportConnector(),
    new MonarchMcpConnector(),
    new PlaidConnector(),
  ];
}
