import type { CloseEvent } from "./close/events";
import type { EinvoiceEvent } from "./einvoice/events";
import type { IntegrityEvent } from "./integrity/events";
import type { PayxEvent } from "./payx/events";
import type { RecurringEvent } from "./recurring/events";
import type { StatementsEvent } from "./statements/events";

/** Who and when, filled in by the reducer's caller (the demo clock). */
export interface BooksBase {
  seq: number;
  by: string;
  /** ISO date: the demo's today. */
  on: string;
}

/** Every step of the books module: append only, like the ledger log. */
export type BooksEvent = BooksBase & (CloseEvent | EinvoiceEvent |
  IntegrityEvent | PayxEvent | RecurringEvent | StatementsEvent);

type Bare<E> = E extends BooksEvent ? Omit<E, keyof BooksBase> : never;
/** An event as a screen makes it: who and when are filled in. */
export type BooksStep = Bare<BooksEvent>;

/** An event as the reducer takes it: who and when named, no seq yet. */
export type BooksDraftEvent = BooksEvent extends infer E
  ? E extends BooksEvent ? Omit<E, "seq"> : never : never;
