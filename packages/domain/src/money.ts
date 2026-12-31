import { z } from "zod";

/**
 * Monetary amounts are always stored and calculated in integer minor units (cents).
 * Safe IEEE-754 integer range covers up to ~$90 trillion without floating-point drift.
 * See ADR-0004.
 */
export type Cents = number;

export const CentsSchema = z
  .number()
  .int("Monetary amount must be an integer number of cents")
  .finite();

export const NonNegativeCentsSchema = CentsSchema.min(0);

/** Decimal rate (e.g., 0.07 = 7%, 0.025 = 2.5%). */
export const RateSchema = z.number().finite().min(-1).max(5);

export function dollarsToCents(dollars: number): Cents {
  return Math.round(dollars * 100);
}

export function centsToDollars(cents: Cents): number {
  return cents / 100;
}

export function formatCents(cents: Cents, options?: { compact?: boolean }): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: options?.compact ? 1 : 0,
    notation: options?.compact ? "compact" : "standard",
  }).format(dollars);
}

export function addCents(...values: Cents[]): Cents {
  return Math.round(values.reduce((acc, v) => acc + v, 0));
}

export function multiplyCents(cents: Cents, factor: number): Cents {
  return Math.round(cents * factor);
}
