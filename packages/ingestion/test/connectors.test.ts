import { describe, expect, it } from "vitest";
import { dollarsToCents } from "@defire/domain";
import { MonarchMcpConnector, parseAccountsCsv } from "../src/connectors.js";

describe("ingestion connectors", () => {
  it("parses a Monarch-style CSV account export into canonical tax buckets", () => {
    const csv = [
      "Account Name,Institution,Account Type,Current Balance,Cost Basis",
      'Joint Brokerage,Vanguard,Brokerage,"$450,000.00","$310,000.00"',
      'Primary Roth IRA,Fidelity,Roth IRA,"$125,000.00",',
      'Family HSA,Fidelity,HSA,"$48,500.00",',
      'Primary Mortgage,Chase,Mortgage,"-$380,000.00",',
    ].join("\n");

    const result = parseAccountsCsv(csv, "hh-demo");
    expect(result.warnings).toHaveLength(0);
    expect(result.accounts).toHaveLength(4);

    expect(result.accounts[0]?.taxBucket).toBe("taxable");
    expect(result.accounts[0]?.balanceCents).toBe(dollarsToCents(450_000));
    expect(result.accounts[0]?.costBasisCents).toBe(dollarsToCents(310_000));

    expect(result.accounts[1]?.taxBucket).toBe("tax_free");
    expect(result.accounts[2]?.taxBucket).toBe("hsa");
    expect(result.accounts[3]?.taxBucket).toBe("liability");
  });

  it("normalizes Monarch Money MCP raw accounts cleanly", () => {
    const connector = new MonarchMcpConnector();
    const result = connector.normalizeMonarchAccounts(
      [
        {
          id: "m-101",
          displayName: "Employer 401(k)",
          institutionName: "Fidelity",
          typeName: "Investment",
          subtypeName: "401k",
          currentBalance: 325000,
        },
      ],
      "hh-demo",
    );

    expect(result.accounts).toHaveLength(1);
    expect(result.accounts[0]?.taxBucket).toBe("tax_deferred");
    expect(result.accounts[0]?.externalAccountId).toBe("m-101");
  });
});
