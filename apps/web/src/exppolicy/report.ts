import { fils, type Fils } from "@payroll/engine";
import type { PolicyClaim } from "./model";

export type GroupBy = "person" | "category" | "centre";

export interface GroupRow {
  key: string;
  name: string;
  claims: PolicyClaim[];
  total: Fils;
  breaches: number;
}

/** The months present in the claims, newest first. */
export const monthsOf = (claims: readonly PolicyClaim[],
  extra: string): string[] => [...new Set([...claims.map((c) =>
  c.date.slice(0, 7)), extra.slice(0, 7)])].sort().reverse();

/**
 * Claims grouped by person, category or cost centre for one month (or
 * all, when month is null). Sums are whole fils, largest first, then by
 * name so the order is stable.
 */
export function groupClaims(claims: readonly PolicyClaim[], by: GroupBy,
  month: string | null, breachesOf: (claimId: string) => number,
  nameOfCategory: (code: string, fallback: string) => string): GroupRow[] {
  const rows = new Map<string, GroupRow>();
  for (const c of claims) {
    if (month !== null && c.date.slice(0, 7) !== month) continue;
    const key = by === "person" ? c.employeeId
      : by === "category" ? c.category : c.centre;
    const name = by === "person" ? c.name : by === "category"
      ? nameOfCategory(c.category, (c.label.split(",")[0] ?? c.label).trim())
      : c.centre;
    const row = rows.get(key) ?? { key, name, claims: [], total: fils(0n),
      breaches: 0 };
    row.claims.push(c);
    row.total = fils(row.total + c.amount);
    row.breaches += breachesOf(c.id);
    rows.set(key, row);
  }
  return [...rows.values()].sort((a, b) => a.total === b.total
    ? a.name.localeCompare(b.name) : a.total > b.total ? -1 : 1);
}

export const sumOf = (rows: readonly GroupRow[]): Fils =>
  fils(rows.reduce((n, r) => n + r.total, 0n));
