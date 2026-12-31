import { eq } from "drizzle-orm";
import {
  AccountSchema,
  HouseholdSchema,
  MortgageSchema,
  ScenarioSchema,
  type Account,
  type Household,
  type Mortgage,
  type Scenario,
} from "@defire/domain";
import { getDb } from "./client.js";
import {
  accountsTable,
  householdsTable,
  mortgagesTable,
  scenariosTable,
} from "./schema.js";

export interface WorkspaceData {
  household: Household;
  accounts: Account[];
  mortgages: Mortgage[];
  scenarios: Scenario[];
}

export async function upsertHousehold(household: Household, dbUrl?: string): Promise<void> {
  const { db } = await getDb(dbUrl);
  const now = new Date().toISOString();
  const validated = HouseholdSchema.parse({ ...household, updatedAt: now });
  await db
    .insert(householdsTable)
    .values({
      id: validated.id,
      name: validated.name,
      payloadJson: JSON.stringify(validated),
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: householdsTable.id,
      set: {
        name: validated.name,
        payloadJson: JSON.stringify(validated),
        updatedAt: now,
      },
    });
}

export async function upsertAccounts(accounts: Account[], dbUrl?: string): Promise<void> {
  const { db } = await getDb(dbUrl);
  const now = new Date().toISOString();
  for (const item of accounts) {
    const validated = AccountSchema.parse(item);
    await db
      .insert(accountsTable)
      .values({
        id: validated.id,
        householdId: validated.householdId,
        name: validated.name,
        taxBucket: validated.taxBucket,
        balanceCents: validated.balanceCents,
        externalSource: validated.externalSource,
        externalAccountId: validated.externalAccountId ?? null,
        payloadJson: JSON.stringify(validated),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: accountsTable.id,
        set: {
          name: validated.name,
          taxBucket: validated.taxBucket,
          balanceCents: validated.balanceCents,
          externalSource: validated.externalSource,
          externalAccountId: validated.externalAccountId ?? null,
          payloadJson: JSON.stringify(validated),
          updatedAt: now,
        },
      });
  }
}

export async function upsertMortgages(mortgages: Mortgage[], dbUrl?: string): Promise<void> {
  const { db } = await getDb(dbUrl);
  const now = new Date().toISOString();
  for (const item of mortgages) {
    const validated = MortgageSchema.parse(item);
    await db
      .insert(mortgagesTable)
      .values({
        id: validated.id,
        householdId: validated.householdId,
        name: validated.name,
        remainingBalanceCents: validated.remainingBalanceCents,
        payloadJson: JSON.stringify(validated),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: mortgagesTable.id,
        set: {
          name: validated.name,
          remainingBalanceCents: validated.remainingBalanceCents,
          payloadJson: JSON.stringify(validated),
          updatedAt: now,
        },
      });
  }
}

export async function upsertScenarios(scenarios: Scenario[], dbUrl?: string): Promise<void> {
  const { db } = await getDb(dbUrl);
  const now = new Date().toISOString();
  for (const item of scenarios) {
    const validated = ScenarioSchema.parse({ ...item, updatedAt: now });
    await db
      .insert(scenariosTable)
      .values({
        id: validated.id,
        householdId: validated.householdId,
        name: validated.name,
        isBaseline: validated.isBaseline,
        payloadJson: JSON.stringify(validated),
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: scenariosTable.id,
        set: {
          name: validated.name,
          isBaseline: validated.isBaseline,
          payloadJson: JSON.stringify(validated),
          updatedAt: now,
        },
      });
  }
}

export async function getActiveWorkspaceData(dbUrl?: string): Promise<WorkspaceData | null> {
  const { db } = await getDb(dbUrl);
  const households = await db.select().from(householdsTable).limit(1);
  const first = households[0];
  if (!first) return null;

  const household = HouseholdSchema.parse(JSON.parse(first.payloadJson));
  const [accountRows, mortgageRows, scenarioRows] = await Promise.all([
    db.select().from(accountsTable).where(eq(accountsTable.householdId, household.id)),
    db.select().from(mortgagesTable).where(eq(mortgagesTable.householdId, household.id)),
    db.select().from(scenariosTable).where(eq(scenariosTable.householdId, household.id)),
  ]);

  return {
    household,
    accounts: accountRows.map((r) => AccountSchema.parse(JSON.parse(r.payloadJson))),
    mortgages: mortgageRows.map((r) => MortgageSchema.parse(JSON.parse(r.payloadJson))),
    scenarios: scenarioRows.map((r) => ScenarioSchema.parse(JSON.parse(r.payloadJson))),
  };
}
