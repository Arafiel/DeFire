import { existsSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "./schema.js";

export type DefireDb = LibSQLDatabase<typeof schema>;

let cachedClient: Client | null = null;
let cachedDb: DefireDb | null = null;
let cachedUrl: string | null = null;

function findWorkspaceRoot(startDir: string): string {
  let current = startDir;
  for (let i = 0; i < 6; i++) {
    if (existsSync(resolve(current, "pnpm-workspace.yaml"))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return startDir;
}

export function resolveDbUrl(overrideUrl?: string): string {
  const raw =
    overrideUrl ??
    process.env.DEFIRE_DB_URL ??
    (process.env.DEFIRE_DB_PATH ? `file:${process.env.DEFIRE_DB_PATH}` : "file:./data/defire.db");

  if (!raw.startsWith("file:")) {
    return raw;
  }

  const filePath = raw.slice("file:".length);
  if (filePath === ":memory:") return raw;

  const baseDir = findWorkspaceRoot(process.cwd());
  const absolutePath = isAbsolute(filePath) ? filePath : resolve(baseDir, filePath);
  mkdirSync(dirname(absolutePath), { recursive: true });
  return `file:${absolutePath}`;
}

export async function getDb(overrideUrl?: string): Promise<{ db: DefireDb; client: Client }> {
  const url = resolveDbUrl(overrideUrl);
  if (cachedDb && cachedClient && cachedUrl === url) {
    return { db: cachedDb, client: cachedClient };
  }

  const client = createClient({ url });
  await ensureSchema(client);
  const db = drizzle(client, { schema });

  cachedClient = client;
  cachedDb = db;
  cachedUrl = url;
  return { db, client };
}

export async function ensureSchema(client: Client): Promise<void> {
  await client.batch([
    `CREATE TABLE IF NOT EXISTS households (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      household_id TEXT NOT NULL,
      name TEXT NOT NULL,
      tax_bucket TEXT NOT NULL,
      balance_cents INTEGER NOT NULL,
      external_source TEXT NOT NULL,
      external_account_id TEXT,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS account_snapshots (
      id TEXT PRIMARY KEY,
      account_id TEXT NOT NULL,
      as_of_date TEXT NOT NULL,
      balance_cents INTEGER NOT NULL,
      cost_basis_cents INTEGER,
      source TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS mortgages (
      id TEXT PRIMARY KEY,
      household_id TEXT NOT NULL,
      name TEXT NOT NULL,
      remaining_balance_cents INTEGER NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS scenarios (
      id TEXT PRIMARY KEY,
      household_id TEXT NOT NULL,
      name TEXT NOT NULL,
      is_baseline INTEGER NOT NULL DEFAULT 0,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
  ]);
}
