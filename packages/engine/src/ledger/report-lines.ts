import { addOrNull, sumOrNull, type Amount } from "./report-types";

/** A posted line of the general ledger as SQL reads it. */
export interface GlLineIn {
  debit: bigint;
  credit: bigint;
  /** The line's journal holds a pay-confidential line. */
  hidden: boolean;
}

export interface GlLineOut {
  debit: Amount;
  credit: Amount;
  /** The account's balance after this line; null once anything is hidden. */
  balance: Amount;
  masked: boolean;
}

/**
 * Amounts and running balance for the lines of one page. `opening` is
 * the balance before the first line (null when a hidden line came
 * earlier). Once a hidden line has been passed every later balance is
 * null: it would hold the hidden amount.
 */
export function runLines(opening: Amount, lines: readonly GlLineIn[])
  : GlLineOut[] {
  let running: Amount = opening;
  return lines.map((l) => {
    running = l.hidden ? null : addOrNull(running, l.debit - l.credit);
    return { debit: l.hidden ? null : l.debit,
      credit: l.hidden ? null : l.credit, balance: running,
      masked: l.hidden };
  });
}

/** One group of a dimension drill-down. */
export interface DimensionSums {
  /** The department id, project id or business-line code; null: none. */
  key: string | null;
  debit: bigint;
  credit: bigint;
  maskedIn: number;
}

export interface DimensionRow {
  key: string | null;
  debit: Amount;
  credit: Amount;
  /** Debit minus credit. */
  net: Amount;
  masked: boolean;
}

export interface DimensionBreakdown {
  rows: DimensionRow[];
  totals: { debit: Amount; credit: Amount; net: Amount };
}

/** Groups of one dimension, hidden where a hidden journal feeds them. */
export function buildDimensionBreakdown(groups: readonly DimensionSums[])
  : DimensionBreakdown {
  const rows = groups.map((g): DimensionRow => {
    const hidden = g.maskedIn > 0;
    return { key: g.key, debit: hidden ? null : g.debit,
      credit: hidden ? null : g.credit,
      net: hidden ? null : g.debit - g.credit, masked: hidden };
  });
  return { rows, totals: {
    debit: sumOrNull(rows.map((r) => r.debit)),
    credit: sumOrNull(rows.map((r) => r.credit)),
    net: sumOrNull(rows.map((r) => r.net)) } };
}
