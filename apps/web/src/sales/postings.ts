import type { DemoState } from "../demo/state";
import type { Mode } from "../ledger/accounts";
import type { BooksPosting } from "../ledger/derive";

/** The journals this module asks for (ledger/books.ts). Filled in by
 * the module's own build; nothing posts until a person acts. */
export function salesPostings(_s: DemoState, _mode: Mode)
  : BooksPosting[] {
  return [];
}
