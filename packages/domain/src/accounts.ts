import { z } from "zod";
import { CentsSchema, NonNegativeCentsSchema, RateSchema } from "./money.js";

export const AccountOwnerSchema = z.enum(["primary", "spouse", "joint"]);
export type AccountOwner = z.infer<typeof AccountOwnerSchema>;

export const AccountTypeSchema = z.enum([
  "checking",
  "hysa",
  "cd",
  "money_market",
  "taxable_brokerage",
  "traditional_401k",
  "traditional_ira",
  "403b",
  "457b",
  "roth_ira",
  "roth_401k",
  "hsa",
  "529",
  "real_estate",
  "mortgage",
  "other_debt",
]);
export type AccountType = z.infer<typeof AccountTypeSchema>;

export const TaxBucketSchema = z.enum([
  "cash",
  "taxable",
  "tax_deferred",
  "tax_free",
  "hsa",
  "education",
  "real_asset",
  "liability",
]);
export type TaxBucket = z.infer<typeof TaxBucketSchema>;

export const ExternalSourceSchema = z.enum([
  "manual",
  "csv_export",
  "monarch_mcp",
  "plaid",
]);
export type ExternalSource = z.infer<typeof ExternalSourceSchema>;

export const AccountSchema = z.object({
  id: z.string().min(1),
  householdId: z.string().min(1),
  name: z.string().min(1),
  institution: z.string().default(""),
  owner: AccountOwnerSchema,
  type: AccountTypeSchema,
  taxBucket: TaxBucketSchema,
  /** Positive for assets; positive principal owed for liabilities (handled by taxBucket === 'liability'). */
  balanceCents: CentsSchema,
  /** Critical for taxable brokerage LTCG & ACA MAGI calculations. */
  costBasisCents: NonNegativeCentsSchema.optional(),
  /** For HSA accounts: unreimbursed medical receipts available for tax-free / MAGI-free reimbursement. */
  hsaReceiptVaultCents: NonNegativeCentsSchema.optional(),
  annualContributionCents: NonNegativeCentsSchema.default(0),
  employerMatchCents: NonNegativeCentsSchema.default(0),
  expectedAnnualReturn: RateSchema.default(0.07),
  externalSource: ExternalSourceSchema.default("manual"),
  externalAccountId: z.string().optional(),
  lastSyncedAt: z.string().datetime().optional(),
});
export type Account = z.infer<typeof AccountSchema>;

export const AccountSnapshotSchema = z.object({
  id: z.string().min(1),
  accountId: z.string().min(1),
  asOfDate: z.string().min(10), // YYYY-MM-DD
  balanceCents: CentsSchema,
  costBasisCents: NonNegativeCentsSchema.optional(),
  source: ExternalSourceSchema.default("manual"),
});
export type AccountSnapshot = z.infer<typeof AccountSnapshotSchema>;

export function inferTaxBucket(type: AccountType): TaxBucket {
  switch (type) {
    case "checking":
    case "hysa":
    case "cd":
    case "money_market":
      return "cash";
    case "taxable_brokerage":
      return "taxable";
    case "traditional_401k":
    case "traditional_ira":
    case "403b":
    case "457b":
      return "tax_deferred";
    case "roth_ira":
    case "roth_401k":
      return "tax_free";
    case "hsa":
      return "hsa";
    case "529":
      return "education";
    case "real_estate":
      return "real_asset";
    case "mortgage":
    case "other_debt":
      return "liability";
  }
}
