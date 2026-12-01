import type { Ledger } from "../../src/ledger/derive";
import { isRegisterJournal } from "../../src/ledger/register";

/**
 * A ledger without its demo opening journals (G2). Since the opening,
 * the books also hold the sample company's seeded sales, supplier bills,
 * stock and fixed assets (ledger/books.ts). A test about another
 * module's own journals (the pay run, a claim, a recurring journal) reads
 * them through this, so it sees only the journals it is about; each
 * such file also holds that the opening is there. The opening itself,
 * and the whole ledger with it, is tested in books-opening.test.ts.
 * The sales register's journals (ledger/register.ts) are left out the
 * same way: they are fee income, not the payroll journal these tests
 * are about, and register.test.ts holds them.
 */
export function withoutOpening(l: Ledger): Ledger {
  const journals = l.journals.filter((j) => j.source !== "opening" &&
    !isRegisterJournal(j.id));
  return { ...l, journals, byId: new Map(journals.map((j) => [j.id, j])) };
}

/** True when every journal of the ledger is a demo opening journal or a
 * sales register journal (the demo's own books, s3). */
export const onlyOpening = (l: Ledger): boolean =>
  l.journals.length > 0 && l.journals.every((j) =>
    j.source === "opening" || isRegisterJournal(j.id));
