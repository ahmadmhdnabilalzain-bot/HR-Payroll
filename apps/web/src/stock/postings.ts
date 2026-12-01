import type { DemoState } from "../demo/state";
import { OPENING_EQUITY, type Mode } from "../ledger/accounts";
import type { BooksPosting, OpeningPosting } from "../ledger/derive";
import {
  ACCRUED,
  COGS,
  INVENTORY,
  WRITTEN_OFF,
  type Movement,
} from "./model";
import { OPENING_VALUE, SEED_MOVES } from "./seed";
import { itemOf, moveOf, world } from "./world";

const SEED_ITEM_COUNT = new Set(SEED_MOVES.map((m) => m.itemId)).size;

/**
 * The journals stock asks for (ledger/books.ts): one journal per
 * movement, derived from the state, so nothing is stored and a journal
 * posts once however often the ledger is rebuilt. Ids are
 * `auto:stock:mov:<movement id>`.
 *
 * - Stock in:  Dr 1320 Inventory,  Cr 2020 Accrued expenses (goods
 *   received; the supplier bill is matched to it later).
 * - Stock out (sale, used, sample): Dr 5510 Cost of goods sold,
 *   Cr 1320, at the average cost.
 * - Written off, damaged or counted short: Dr 5520 Stock written off,
 *   Cr 1320. Counted over: Dr 1320, Cr 5520.
 * - A void is its own journal: the original's two lines, sides swapped,
 *   on the void's date. The original stays.
 *
 * The seeded opening counts are history from before the ledger's
 * window: they are not live journals, they post as the DEMO OPENING
 * (`stockOpening`, G2). A movement worth nothing posts nothing.
 */
export const RULE = "stock-movement";

type Lines = readonly [string, string];

/** A transfer moves value between places inside 1320: no journal. */
const isInternal = (m: Movement): boolean => m.xfer !== null;

/** The accounts a movement debits and credits, in that order. */
export function sidesOf(m: Movement, orig?: Movement): Lines {
  if (m.kind === "void" && orig !== undefined) {
    const [d, c] = sidesOf(orig);
    return [c, d];
  }
  if (m.kind === "in") return [INVENTORY, ACCRUED];
  if (m.kind === "out") return [COGS, INVENTORY];
  return m.dir === 1 ? [INVENTORY, WRITTEN_OFF]
    : [WRITTEN_OFF, INVENTORY];
}

const WORDS: Record<string, string> = { in: "Stock in", out: "Stock out",
  adjust: "Stock adjustment", void: "Stock movement taken back" };

export function stockPostings(s: DemoState, _mode: Mode): BooksPosting[] {
  const w = world(s.stock);
  const out: BooksPosting[] = [];
  for (const m of s.stock.moves) {
    if (m.value === 0 || isInternal(m)) continue;
    const [debit, credit] = sidesOf(m, m.voids === null ? undefined
      : moveOf(w, m.voids));
    const code = itemOf(w, m.itemId)?.code ?? m.itemId;
    const v = BigInt(m.value);
    out.push({ id: `auto:stock:mov:${m.id}`, date: m.date, by: m.by,
      detail: `${WORDS[m.kind]}: ${code}`, source: "stock", ruleId: RULE,
      lines: [{ account: debit, debit: v, credit: 0n },
        { account: credit, debit: 0n, credit: v }] });
  }
  // A transfer received short: the units that never arrived are written
  // off, once, on the day it was received. Nothing posts for the
  // dispatch or for the units that did arrive.
  for (const x of s.stock.xfers) {
    if (x.status !== "received" || x.shortValue === 0) continue;
    const v = BigInt(x.shortValue);
    const code = itemOf(w, x.itemId)?.code ?? x.itemId;
    out.push({ id: `auto:stock:xfer:${x.id}`, date: x.closed, by: x.by,
      detail: `Stock lost in transit: ${code}`, source: "stock",
      ruleId: RULE, lines: [{ account: WRITTEN_OFF, debit: v, credit: 0n },
        { account: INVENTORY, debit: 0n, credit: v }] });
  }
  return out;
}

/**
 * The DEMO OPENING journal of the seeded stock (ledger/books.ts, G2):
 * the seeded opening value (stock at the places plus the transfer on
 * its way), Dr 1320 Inventory, Cr 3090 Opening balances (nothing is owed
 * for stock held before the window), as ONE line on the day of the first
 * count. With the live movements, 1320 holds the stock valuation's total,
 * to the fil.
 */
export function stockOpening(_s: DemoState, _mode: Mode): OpeningPosting[] {
  if (OPENING_VALUE <= 0) return [];
  const total = BigInt(OPENING_VALUE);
  const first = SEED_MOVES[0]!;
  return [{ id: "open:stock:count", date: first.date, by: first.by,
    detail: `Opening stock count, ${String(SEED_ITEM_COUNT)} items`,
    part: "stock", ruleId: RULE,
    lines: [{ account: INVENTORY, debit: total, credit: 0n },
      { account: OPENING_EQUITY, debit: 0n, credit: total }] }];
}
