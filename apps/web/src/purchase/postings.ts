import { purchaseNet } from "@payroll/engine";
import type { DemoState } from "../demo/state";
import type { Mode } from "../ledger/accounts";
import { world } from "../payables/world";
import type { Milli, Order, OrderLine, PurchaseState } from "./model";
import { accrualAccount, stockPort, type StockPort } from "./ports";
import { SEEDED } from "./seed";

/**
 * Journals the Purchase module asks for, as plain data derived from its
 * own state (contract rule 4). The controller adds `purchasePostings`
 * to the ledger's posting hook at merge; this file never touches
 * ledger/books.ts or ledger/derive.ts. Period locks are the hook's.
 *
 * GOODS RECEIVED NOT BILLED. Each receipt: Dr the line's account (the
 * stock account when stock is on and the line is a known item), Cr
 * 2020 Accrued expenses, net of VAT, at the order price. Each bill
 * handed to Payables, once Payables BOOKS it (or it is paid): the
 * accrual it covers is reversed (Dr 2020, Cr the same account), and
 * Payables' own bill journal carries the real expense and VAT. A
 * draft, waiting or declined bill clears nothing.
 *
 * Values are cumulative ("telescoping"): a step's amount is the net of
 * the running quantity after it less the net before it, so rounding
 * never piles up and a line fully received and fully billed leaves
 * exactly nothing in 2020. Every journal balances and has a stable id,
 * so a step taken back removes its journal and a rebuild never
 * doubles one.
 *
 * SEEDED rows (seed.ts) are history from before the ledger's window,
 * as Payables' seeded bills are (ledger/supplier.ts): a seeded receipt
 * accrues nothing and a seeded bill clears nothing, whatever its state
 * later, and neither counts in the running totals, so a receipt or bill
 * made in the demo accrues and clears only its own goods and 2020 never
 * goes below zero.
 */
export interface PurchasePosting {
  id: string;
  date: string;
  by: string;
  detail: string;
  ruleId: string;
  lines: readonly { account: string; debit: bigint; credit: bigint }[];
}

export const ACCRUED = "2020";
export const RULE_GRNI = "purchase-grni";
export const RULE_CLEAR = "purchase-grni-clear";

type Line = PurchasePosting["lines"][number];

const key = (o: Order, l: OrderLine): string => `${o.id}:${l.id}`;

/** Value of the step from `before` to `after` on the running total. */
const step = (before: Milli, after: Milli, unit: number): number =>
  purchaseNet(after, unit) - purchaseNet(before, unit);

/** Add an amount to an account's group (insertion order kept). */
function add(g: Map<string, number>, account: string, n: number): void {
  if (n !== 0) g.set(account, (g.get(account) ?? 0) + n);
}

/** Accounts against 2020: `debitSide` true puts the accounts on Dr. */
function linesOf(g: Map<string, number>, debitSide: boolean): Line[] {
  const out: Line[] = [];
  let total = 0n;
  for (const [account, n] of g) {
    if (n === 0) continue;
    const v = BigInt(n);
    total += v;
    out.push(debitSide ? { account, debit: v, credit: 0n }
      : { account, debit: 0n, credit: v });
  }
  if (total === 0n) return [];
  out.push(debitSide ? { account: ACCRUED, debit: 0n, credit: total }
    : { account: ACCRUED, debit: total, credit: 0n });
  return out;
}

/** The journals with a given stock port (tests pass their own). */
export function purchasePostingsWith(s: Pick<DemoState, "purchase" |
  "payables">, stock: StockPort): PurchasePosting[] {
  const p: PurchaseState = s.purchase;
  const out: PurchasePosting[] = [];
  const orderOf = (id: string): Order | undefined =>
    p.orders.find((x) => x.id === id);
  // Received so far, per order line, in receipt order.
  const got = new Map<string, Milli>();
  for (const r of p.receipts) {
    if (SEEDED.has(r.id)) continue;
    const o = orderOf(r.orderId);
    if (o === undefined) continue;
    const g = new Map<string, number>();
    for (const rl of r.lines) {
      const l = o.lines.find((x) => x.id === rl.orderLineId);
      if (l === undefined || rl.qtyMilli <= 0) continue;
      const before = got.get(key(o, l)) ?? 0;
      got.set(key(o, l), before + rl.qtyMilli);
      add(g, accrualAccount(l, stock), step(before, before + rl.qtyMilli,
        l.unitFils));
    }
    const lines = linesOf(g, true);
    if (lines.length > 0) {
      out.push({ id: `auto:purchase:grn:${r.id}`, date: r.date, by: r.by,
        detail: `${r.number} (${o.number}): goods received not billed`,
        ruleId: RULE_GRNI, lines });
    }
  }
  // Cleared so far, per order line, in the order bills were entered.
  const w = world(s.payables);
  const cleared = new Map<string, Milli>();
  for (const i of p.invoices) {
    if (SEEDED.has(i.id) || i.state !== "handed-off" || i.billId === null) {
      continue;
    }
    const bill = w.bills.find((x) => x.id === i.billId);
    if (bill === undefined || (bill.state !== "booked" &&
      bill.state !== "paid")) continue;
    const o = orderOf(i.orderId);
    if (o === undefined) continue;
    const g = new Map<string, number>();
    for (const il of i.lines) {
      const l = o.lines.find((x) => x.id === il.orderLineId);
      if (l === undefined) continue;
      const before = cleared.get(key(o, l)) ?? 0;
      const room = Math.max(0, (got.get(key(o, l)) ?? 0) - before);
      const q = Math.min(Math.max(0, il.qtyMilli), room);
      cleared.set(key(o, l), before + q);
      add(g, accrualAccount(l, stock), step(before, before + q,
        l.unitFils));
    }
    const lines = linesOf(g, false);
    if (lines.length > 0) {
      out.push({ id: `auto:purchase:clear:${i.id}`,
        date: bill.decidedOn ?? i.issueDate,
        by: bill.decidedBy ?? i.handedBy ?? i.by,
        detail: `${i.number} (${o.number}): goods received not billed, ` +
          `cleared by bill ${i.supplierRef}`,
        ruleId: RULE_CLEAR, lines });
    }
  }
  return out;
}

/** The module's journals (the ledger hook calls this at merge). The
 * accounts are the same in both ledger modes. */
export function purchasePostings(s: Pick<DemoState, "purchase" |
  "payables">, _mode: Mode): PurchasePosting[] {
  return purchasePostingsWith(s, stockPort());
}

/** Debits less credits over the journals: 0n when they balance. */
export function postingsBalance(list: readonly PurchasePosting[]): bigint {
  let n = 0n;
  for (const j of list) for (const l of j.lines) n += l.debit - l.credit;
  return n;
}

/**
 * The DEMO OPENING journal of the seeded receipts (ledger/books.ts,
 * G2): what `purchasePostingsWith` leaves out. Per seeded order, the
 * goods its seeded receipts brought in, less what its seeded bills
 * cleared once Payables booked them, at the order price: Dr the line's
 * account, Cr 2020. PO-0001's receipt is cleared by its booked bill
 * (bill-s4) and nets to nothing; PO-0002's six docking stations are
 * received and not billed (2,040.00), the Commitments page's
 * "received, not billed". Stable ids; nothing is stored.
 */
export function purchaseOpening(s: Pick<DemoState, "purchase" |
  "payables">, _mode: Mode): PurchasePosting[] {
  const p: PurchaseState = s.purchase;
  const w = world(s.payables);
  const out: PurchasePosting[] = [];
  for (const o of p.orders) {
    const recs = p.receipts.filter((r) => SEEDED.has(r.id) &&
      r.orderId === o.id);
    if (recs.length === 0) continue;
    const bills = p.invoices.filter((i) => SEEDED.has(i.id) &&
      i.orderId === o.id && i.state === "handed-off" &&
      i.billId !== null && ["booked", "paid"].includes(
        w.bills.find((b) => b.id === i.billId)?.state ?? ""));
    const g = new Map<string, number>();
    for (const l of o.lines) {
      const got = recs.reduce((n, r) => n + r.lines.filter((x) =>
        x.orderLineId === l.id).reduce((m, x) => m + x.qtyMilli, 0), 0);
      const billed = Math.min(got, bills.reduce((n, i) => n + i.lines
        .filter((x) => x.orderLineId === l.id)
        .reduce((m, x) => m + Math.max(0, x.qtyMilli), 0), 0));
      add(g, l.account, step(billed, got, l.unitFils));
    }
    const lines = linesOf(g, true);
    if (lines.length === 0) continue;
    const last = recs.map((r) => r.date).sort().pop()!;
    out.push({ id: `open:purchase:grni:${o.id}`, date: last,
      by: recs[recs.length - 1]!.by,
      detail: `${o.number}: goods received not billed`,
      ruleId: RULE_GRNI, lines });
  }
  return out;
}
