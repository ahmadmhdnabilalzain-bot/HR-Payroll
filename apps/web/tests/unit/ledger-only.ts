import type { Ledger } from "../../src/ledger/derive";

/**
 * A ledger without its demo opening journals (G2). Since the opening,
 * the books also hold the sample company's seeded sales, supplier bills,
 * stock and fixed assets (ledger/books.ts). A test about another
 * module's own journals (the pay run, a claim, a recurring journal) reads
 * them through this, so it sees only the journals it is about; each
 * such file also holds that the opening is there. The opening itself,
 * and the whole ledger with it, is tested in books-opening.test.ts.
 */
export function withoutOpening(l: Ledger): Ledger {
  const journals = l.journals.filter((j) => j.source !== "opening");
  return { ...l, journals, byId: new Map(journals.map((j) => [j.id, j])) };
}

/** True when every journal of the ledger is a demo opening journal. */
export const onlyOpening = (l: Ledger): boolean =>
  l.journals.length > 0 && l.journals.every((j) => j.source === "opening");

const HERE = Object.keys(import.meta.glob("../../src/*/module.ts"));
const has = (m: string): boolean =>
  HERE.includes(`../../src/${m}/module.ts`);

/** How many demo opening journals the modules in this copy bring: sales
 * 7, supplier bills 6, stock 1, fixed assets 4, purchase 1 (a client copy
 * that deleted a module has fewer). */
export const OPENING_JOURNALS: number = (has("sales") ? 7 : 0) +
  (has("payables") ? 6 : 0) + (has("stock") ? 1 : 0) +
  (has("assets") ? 4 : 0) + (has("purchase") ? 1 : 0);
