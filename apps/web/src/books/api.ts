import { useDemo } from "../demo/state";
import { useLedger, type LedgerApi } from "../ledger/sources";
import type { BooksEvent, BooksDraftEvent, BooksStep } from "./types";

export interface BooksApi {
  /** The ledger for the signed-in person (journals, today, mode, me). */
  api: LedgerApi;
  /** The books log, oldest first. */
  log: readonly BooksEvent[];
  /** Adds one step (who and when are filled in). */
  add(step: BooksStep): void;
}

/** The books log and the ledger together (suspends while chunks load). */
export function useBooks(): BooksApi {
  const api = useLedger();
  const { dispatch } = useDemo();
  return { api, log: api.s.booksLog,
    add: (step) => dispatch({ type: "books-log", event: { ...step,
      by: api.me, on: api.today } as BooksDraftEvent }) };
}
