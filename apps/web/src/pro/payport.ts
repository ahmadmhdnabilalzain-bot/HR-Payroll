import type { ReactNode } from "react";
import type { ProHandoff, ProSlice } from "../demo/pro-state";
import type { DemoState } from "../demo/state";
import type { CaseView } from "./model";
import type { BankView, PayableView } from "./money";

/**
 * Where the PRO desk meets supplier payables. The desk's own steps (the
 * quotation, HR's and Finance's acceptance, the work, the invoice, the
 * close) read nothing from payables; the money half (hand-off, the bill,
 * how it was paid, the bank statement) is one folder, pro/payables, and
 * reaches the desk only through this port. Where that folder is not
 * there (a copy made without Finance) the port says "no payables": no
 * hand-off or payment step is asked for, and the desk runs on.
 */
export interface PayPort {
  /** Payables is part of this build: a case is handed over and paid. */
  on: boolean;
  /** The state of a bill (as payables keeps it), or undefined. */
  billState(s: ProSlice, billId: string): string | undefined;
  /** The bill, its batch and the firm's account, read from payables. */
  payable(s: DemoState, h: ProHandoff): PayableView | null;
  /** What the account statement shows of the batch. */
  bank(s: DemoState, p: PayableView | null): BankView;
  /** May the seat act as Finance on a quotation? */
  mayFinance(s: DemoState): boolean;
  /** The payables page a finance seat is sent to for a case, if any. */
  billsHref(s: DemoState, caseId: string): string | null;
  /** The hand-off, payable and payment block of the Case page. */
  Panel?: (p: { c: CaseView }) => ReactNode;
}

/** No payables: HR and the General manager accept as Finance (the
 * seat check without its Payables grant), nothing is handed over. */
const NONE: PayPort = {
  on: false,
  billState: () => undefined,
  payable: () => null,
  bank: () => ({ state: "none", on: null }),
  mayFinance: (s) => !s.readOnly && (s.role === "hr" || s.role === "gm"),
  billsHref: () => null,
};

const FILES = import.meta.glob<{ default?: PayPort }>(
  "./payables/port.tsx", { eager: true });

let found: PayPort | undefined;

/** The port, found on first use so import cycles read nothing early. */
export function payPort(): PayPort {
  found ??= Object.values(FILES)[0]?.default ?? NONE;
  return found;
}
