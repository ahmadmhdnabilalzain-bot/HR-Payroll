import type { GrantId } from "../nav/seats";
import type { LedgerEvent } from "../ledger/state";
import type { Seat } from "./access";
import { mayWork, seatOfState } from "./access";
import {
  SALES_INITIAL,
  type Alloc,
  type CustomerFields,
  type Method,
  type SalesSlice,
  type SalesState,
} from "./model";
import { reduceDocs } from "./reduceDocs";
import { reduceMoney } from "./reduceMoney";
import type { LineInput } from "./rules";

/** What a person types for a quote or an invoice; ids are made here. */
export interface DocInput {
  /** "" for a new one. */
  id: string;
  customerId: string;
  date: string;
  lines: LineInput[];
}

export type SalesAction =
  | { type: "sal-customer-add"; fields: CustomerFields; by: string;
    on: string }
  | { type: "sal-customer-edit"; id: string; fields: CustomerFields;
    by: string }
  | { type: "sal-quote-save"; doc: DocInput; by: string; on: string }
  | { type: "sal-quote-send"; id: string; by: string; on: string }
  | { type: "sal-quote-decide"; id: string; verdict: "accept" | "decline";
    note: string; by: string; on: string }
  | { type: "sal-quote-convert"; id: string; by: string; on: string }
  | { type: "sal-inv-save"; doc: DocInput; by: string; on: string }
  | { type: "sal-inv-submit"; id: string; by: string; dupReason: string }
  | { type: "sal-inv-takeback"; id: string; by: string }
  | { type: "sal-inv-decide"; id: string; verdict: "sign-off" | "decline";
    by: string; on: string; reason: string }
  | { type: "sal-inv-undo"; id: string; by: string }
  | { type: "sal-inv-void"; id: string; reason: string; date: string;
    by: string; on: string }
  | { type: "sal-cn-decide"; id: string; verdict: "sign-off" | "decline";
    reason: string; by: string; on: string }
  | { type: "sal-void-undo"; id: string; by: string }
  | { type: "sal-rcpt-add"; date: string; method: Method;
    reference: string; allocs: Alloc[]; by: string; on: string }
  | { type: "sal-rcpt-undo"; id: string; by: string; date: string;
    on: string }
  | { type: "sal-stmt-add"; date: string; text: string; amount: number;
    by: string };

export const SALES_TYPES = ["sal-customer-add", "sal-customer-edit",
  "sal-quote-save", "sal-quote-send", "sal-quote-decide",
  "sal-quote-convert", "sal-inv-save", "sal-inv-submit",
  "sal-inv-takeback", "sal-inv-decide", "sal-inv-undo", "sal-inv-void",
  "sal-cn-decide", "sal-void-undo", "sal-rcpt-add", "sal-rcpt-undo",
  "sal-stmt-add"] as const;

/** What the reducer reads besides its own slice. */
export type Host = SalesSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean;
  ledgerLog: readonly LedgerEvent[] };

/** The one reducer: a refused step returns the state unchanged. */
export function reduceSales<S extends Host>(s: S, a: SalesAction): S {
  const seat = seatOfState(s);
  if (!mayWork(seat)) return s;
  const next = reduceDocs(s.sales, a, seat, s.ledgerLog) ??
    reduceMoney(s.sales, a, seat, s.ledgerLog);
  return next === null || next === s.sales ? s : { ...s, sales: next };
}

export { SALES_INITIAL };
export type { SalesSlice, SalesState };
