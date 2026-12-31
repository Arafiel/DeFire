import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const householdsTable = sqliteTable("households", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const accountsTable = sqliteTable("accounts", {
  id: text("id").primaryKey(),
  householdId: text("household_id").notNull(),
  name: text("name").notNull(),
  taxBucket: text("tax_bucket").notNull(),
  balanceCents: integer("balance_cents").notNull(),
  externalSource: text("external_source").notNull(),
  externalAccountId: text("external_account_id"),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const accountSnapshotsTable = sqliteTable("account_snapshots", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  asOfDate: text("as_of_date").notNull(),
  balanceCents: integer("balance_cents").notNull(),
  costBasisCents: integer("cost_basis_cents"),
  source: text("source").notNull(),
});

export const mortgagesTable = sqliteTable("mortgages", {
  id: text("id").primaryKey(),
  householdId: text("household_id").notNull(),
  name: text("name").notNull(),
  remainingBalanceCents: integer("remaining_balance_cents").notNull(),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const scenariosTable = sqliteTable("scenarios", {
  id: text("id").primaryKey(),
  householdId: text("household_id").notNull(),
  name: text("name").notNull(),
  isBaseline: integer("is_baseline", { mode: "boolean" }).notNull().default(false),
  payloadJson: text("payload_json").notNull(),
  updatedAt: text("updated_at").notNull(),
});
