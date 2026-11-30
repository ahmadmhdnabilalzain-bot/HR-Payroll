import { defineModule, slice } from "../kernel/define";
import {
  BOOKS_INITIAL,
  reduceBooks,
  type BooksAction,
  type BooksSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends BooksSlice {}
  interface ActionMap { books: BooksAction }
  interface SectionMap { books: true }
}

/**
 * The books of a small company (LEDGER 24dm): statements, the integrity
 * check, month-end close, recurring journals, e-invoice import and the
 * supplier extras, on top of the ledger. Off for the bank demo, on for
 * the sme tenants (`sectors`), so the default story never moves.
 */
export default defineModule({
  id: "books",
  title: "Books of a small company",
  sections: ["books"],
  sectors: ["sme"],
  slices: () => [
    slice<BooksAction>({ id: "books", initial: BOOKS_INITIAL,
      types: { "books-log": true }, reduce: reduceBooks }),
  ],
});
