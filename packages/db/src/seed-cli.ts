import { resolveDbUrl } from "./client.js";
import { seedDemoWorkspace } from "./seed.js";

async function main() {
  const url = resolveDbUrl();
  const data = await seedDemoWorkspace(url);
  console.log(
    `Seeded DeFire SQLite database at ${url} with household "${data.household.name}", ${data.accounts.length} accounts, ${data.mortgages.length} mortgages, and ${data.scenarios.length} scenarios.`,
  );
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
