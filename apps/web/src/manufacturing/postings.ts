import type { DemoState } from "../demo/state";
import type { Mode } from "../ledger/accounts";
import type { BooksPosting } from "../ledger/derive";
import { orderOf, partOf } from "./world";

/**
 * The journals Manufacturing asks for (ledger/books.ts), one per event,
 * derived from the state, so nothing is stored and a journal posts once
 * however often the ledger is rebuilt. Ids are `auto:mfg:<kind>:<id>`;
 * taking a step back removes its row and its journal with it.
 *
 * - Material issued:  Dr 1330 Work in progress, Cr 1320 Inventory (a
 *   bought part) or 1340 Finished goods (a made part used in another),
 *   at standard cost. A return is the same journal the other way.
 * - Labour and overhead (an operation, or rework): Dr 1330, Cr 5540
 *   Production costs absorbed, minutes at the centre's standard rates.
 * - Subcontract fee (the step back from the supplier): Dr 1330, Cr 2020
 *   Accrued expenses; the supplier's bill is matched in Payables.
 * - Good units received: Dr 1340 Finished goods, Cr 1330, at standard.
 * - Order closed: the difference between what the order cost and the
 *   standard of its good units. Dr 5530 Production variances, Cr 1330
 *   when dearer, the other way when cheaper. WIP of the order is then
 *   nil: what went in equals what came out plus the variance.
 *
 * Seeded history (opening counts, the finished order) posts nothing, so
 * the default story's trial balance is unchanged. A row worth nothing
 * posts nothing.
 */
export const RULE = "manufacturing";
export const WIP = "1330";
export const FINISHED = "1340";
export const RAW = "1320";
export const ABSORBED = "5540";
export const VARIANCE = "5530";
export const ACCRUED = "2020";

type Side = readonly [string, string];

const one = (id: string, date: string, by: string, detail: string,
  [dr, cr]: Side, value: number): BooksPosting[] => {
  if (value === 0) return [];
  const [d, c] = value > 0 ? [dr, cr] : [cr, dr];
  const v = BigInt(Math.abs(value));
  return [{ id: `auto:mfg:${id}`, date, by, detail, source: "manufacturing",
    ruleId: RULE, lines: [{ account: d, debit: v, credit: 0n },
      { account: c, debit: 0n, credit: v }] }];
};

export function manufacturingPostings(s: DemoState, _mode: Mode)
  : BooksPosting[] {
  const m = s.mfg;
  const out: BooksPosting[] = [];
  const no = (id: string): string => orderOf(m, id)?.number ?? id;
  // An order with history before the books window posts nothing at all.
  const seedOrder = (id: string): boolean => orderOf(m, id)?.seed === true;
  for (const i of m.issues) {
    if (i.seed || seedOrder(i.orderId)) continue;
    const kind = partOf(m, i.partId)?.kind ?? "raw";
    out.push(...one(`iss:${i.id}`, i.date, i.by,
      `Material to ${no(i.orderId)}`,
      [WIP, kind === "raw" ? RAW : FINISHED], i.value));
  }
  for (const l of m.opLogs) {
    if (l.seed || seedOrder(l.orderId)) continue;
    const word = l.kind === "rework" ? "Rework" : "Operation";
    out.push(...one(`op:${l.id}`, l.date, l.by,
      `${word} on ${no(l.orderId)}`, [WIP, ABSORBED],
      l.labour + l.overhead));
    out.push(...one(`sub:${l.id}`, l.date, l.by,
      `Subcontract fee on ${no(l.orderId)}`, [WIP, ACCRUED], l.fee));
  }
  for (const r of m.receipts) {
    if (r.seed || seedOrder(r.orderId)) continue;
    out.push(...one(`rcv:${r.id}`, r.date, r.by,
      `Finished goods from ${no(r.orderId)}`, [FINISHED, WIP], r.value));
  }
  for (const o of m.orders) {
    if (o.seed || o.closed === null) continue;
    out.push(...one(`var:${o.id}`, o.closed.date, o.closed.by,
      `Variance on ${o.number}`, [VARIANCE, WIP], o.closed.total));
  }
  return out;
}
