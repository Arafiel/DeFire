import { z } from "zod";
import { AccountSchema, AccountSnapshotSchema, ExternalSourceSchema } from "./accounts.js";

export const NormalizedImportPayloadSchema = z.object({
  source: ExternalSourceSchema,
  importedAt: z.string().datetime(),
  accounts: z.array(AccountSchema),
  snapshots: z.array(AccountSnapshotSchema).default([]),
  warnings: z.array(z.string()).default([]),
});
export type NormalizedImportPayload = z.infer<typeof NormalizedImportPayloadSchema>;

export interface DataConnectorConfig {
  householdId: string;
  options?: Record<string, unknown>;
}

/**
 * Unified interface implemented by every financial data ingestion source:
 * Manual entry, CSV/OFX exports (Monarch, brokerages), Monarch Money MCP bridge, and Plaid.
 * See ADR-0005.
 */
export interface DataConnector {
  readonly id: z.infer<typeof ExternalSourceSchema>;
  readonly displayName: string;
  readonly description: string;
  isConfigured(): boolean;
  importData(config: DataConnectorConfig): Promise<NormalizedImportPayload>;
}
