import type { LedgerEvent } from "../ledger/state";
import { whyNotBooks } from "./rules";
import type { BooksDraftEvent, BooksEvent } from "./types";

/**
 * The books module's own log (LEDGER 24dm): append only, like the
 * ledger's. Closes, recurring journal runs, e-invoice drafts, supplier
 * extras and integrity checks are each one entry. Nothing here is a
 * decision in the approvals inbox, so HR's "Waiting for a decision"
 * never moves. An untouched demo has an empty log.
 */
export interface BooksSlice {
  booksLog: BooksEvent[];
  nextBooks: number;
}

export type BooksAction = { type: "books-log"; event: BooksDraftEvent };

export const BOOKS_INITIAL: BooksSlice = { booksLog: [], nextBooks: 1 };

/** The ledger's log, when the host state has one (the rules read it). */
const ledgerOf = (s: object): readonly LedgerEvent[] | undefined =>
  (s as { ledgerLog?: LedgerEvent[] }).ledgerLog;

export function reduceBooks<S extends BooksSlice>(s: S, a: BooksAction): S {
  if (whyNotBooks(s.booksLog, a.event, ledgerOf(s)) !== null) return s;
  return { ...s, booksLog: [...s.booksLog,
    { ...a.event, seq: s.nextBooks } as BooksEvent],
  nextBooks: s.nextBooks + 1 };
}
