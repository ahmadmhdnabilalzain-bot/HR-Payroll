import { formatLedgerMoney, ledgerFils } from "@payroll/engine";

/**
 * The engine's report models hold amounts as bigint fils (or null when
 * withheld). On the wire an amount is a LedgerMoney string; null stays
 * null. Nothing else in a report is a bigint.
 */
export function toWire(v: unknown): unknown {
  if (typeof v === "bigint") return formatLedgerMoney(ledgerFils(v));
  if (Array.isArray(v)) return v.map(toWire);
  if (v !== null && typeof v === "object") {
    return Object.fromEntries(Object.entries(v).map(([k, x]) =>
      [k, toWire(x)]));
  }
  return v;
}
