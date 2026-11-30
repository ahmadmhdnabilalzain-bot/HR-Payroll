import { addPostingHook } from "../ledger/sources";
import { audit, defineModule, slice } from "../kernel/define";
import { payxPostings } from "./payx/postings";
import { AREAS as BOOKS_AREAS } from "./areas";
import { booksAudit } from "./audit";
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

addPostingHook((s, mode) => payxPostings(s.booksLog, mode));

/**
 * The books of a small company (LEDGER 24dm): statements, the integrity
 * check, month-end close, recurring journals, e-invoice import and the
 * supplier extras, on top of the ledger. On everywhere (owner ruling 24dm).
 * Its pages post nothing to the default story, so no figure moves.
 */
export default defineModule({
  id: "books",
  title: "Books of a small company",
  sections: ["books"],
  slices: () => [
    slice<BooksAction>({ id: "books", initial: BOOKS_INITIAL,
      types: { "books-log": true }, reduce: reduceBooks }),
  ],
  areas: () => [{ group: "books", areas: BOOKS_AREAS }],
  audit: () => [
    audit<BooksAction>({ "books-log": true }, (a, c) =>
      booksAudit(a, c.make, c.who)),
  ],
});
