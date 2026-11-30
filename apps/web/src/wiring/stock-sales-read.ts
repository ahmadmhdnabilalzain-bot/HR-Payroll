import type { DemoState } from "../demo/state";
import { SALES_INITIAL, type DocLine } from "../sales/model";
import { SEEDED_IDS } from "../sales/seed";
import { world as salesWorld } from "../sales/world";
import { STOCK_INITIAL, type Item, type Movement } from "../stock/model";
import { itemOf, positionOf, voidOf, world as stockWorld }
  from "../stock/world";

/** Just the two slices this adapter reads. */
export type Host = Pick<DemoState, "stock" | "sales">;

export const EMPTY_HOST: Host = { stock: STOCK_INITIAL,
  sales: SALES_INITIAL } as Host;

const esc = (t: string): string => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Which stock item a line text names: its code as a whole token
 * (longest code wins), else the item's exact name. Null: not stocked.
 */
export function itemForText(items: readonly Item[], text: string)
  : Item | null {
  const up = text.toUpperCase();
  const byCode = items.filter((i) => new RegExp(
    `(^|[^A-Z0-9._-])${esc(i.code.toUpperCase())}($|[^A-Z0-9._-])`)
    .test(up)).sort((a, b) => b.code.length - a.code.length)[0];
  if (byCode !== undefined) return byCode;
  const t = text.trim().toLowerCase();
  return t === "" ? null : items.find((i) =>
    i.name.trim().toLowerCase() === t) ?? null;
}

/** Units each stocked item needs for a set of lines (same item summed). */
export function needsOf(items: readonly Item[],
  lines: readonly Pick<DocLine, "description" | "qty">[])
  : Map<string, number> {
  const n = new Map<string, number>();
  for (const l of lines) {
    const it = itemForText(items, l.description);
    if (it !== null) n.set(it.id, (n.get(it.id) ?? 0) + l.qty);
  }
  return n;
}

/** The live (not taken back) sale movements booked for an invoice. */
export function liveOuts(s: Host, number: string): Movement[] {
  if (number === "") return [];
  const w = stockWorld(s.stock);
  return w.moves.filter((m) => m.kind === "out" && m.reason === "sale" &&
    m.ref === number && voidOf(w, m.id) === undefined);
}

/**
 * Units one place can give (on hand less holds) less the units on
 * invoices waiting for sign-off (they will leave when signed). Never
 * below zero. Reads state only.
 */
export function freeStock(s: Host, itemId: string): number {
  const w = stockWorld(s.stock);
  if (itemOf(w, itemId) === undefined) return 0;
  const held = salesWorld(s.sales).invoices
    .filter((i) => i.state === "waiting" && i.void === null)
    .reduce((n, i) => n + (needsOf(w.items, i.lines).get(itemId) ?? 0), 0);
  // A sale is issued from ONE place (stock-sales.adapter.ts), so what
  // can be promised is the most any one place can give, less its holds.
  const most = w.places.reduce((m, pl) => Math.max(m,
    positionOf(w, itemId, "9999-12-31", pl.id).qty - w.res.filter((r) =>
      r.itemId === itemId && r.locId === pl.id && r.status === "held")
      .reduce((n, r) => n + r.qty, 0)), 0);
  return Math.max(0, most - held);
}

export interface LineStock {
  itemId: string; code: string; onHand: number; free: number;
  /** True when the line's units exceed the free stock. */
  short: boolean;
}

/** Stock for a sales quote or invoice line; null: not a stocked item. */
export function stockForLine(s: Host,
  line: { description: string; qty?: number }): LineStock | null {
  const w = stockWorld(s.stock);
  const it = itemForText(w.items, line.description);
  if (it === null) return null;
  const free = freeStock(s, it.id);
  return { itemId: it.id, code: it.code, free,
    onHand: positionOf(w, it.id).qty, short: (line.qty ?? 0) > free };
}

export interface CannotIssue {
  invoiceId: string; number: string; itemId: string; code: string;
  qty: number;
}

/**
 * Issued invoices whose stock did not leave (stock refused, for example
 * not enough on hand). The invoice stands; this derived list names it.
 */
export function cannotIssueStock(s: Host): CannotIssue[] {
  const w = stockWorld(s.stock);
  const out: CannotIssue[] = [];
  for (const i of salesWorld(s.sales).invoices) {
    if (i.state !== "issued" || i.void !== null || i.number === "" ||
      SEEDED_IDS.has(i.id)) continue;
    const have = liveOuts(s, i.number);
    for (const [itemId, qty] of needsOf(w.items, i.lines)) {
      const got = have.filter((m) => m.itemId === itemId)
        .reduce((n, m) => n + m.qty, 0);
      if (got < qty) out.push({ invoiceId: i.id, number: i.number, itemId,
        code: itemOf(w, itemId)?.code ?? itemId, qty });
    }
  }
  return out;
}
