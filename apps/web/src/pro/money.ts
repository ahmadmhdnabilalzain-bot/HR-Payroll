import { addDays } from "@payroll/engine";
import {
  acceptedQuote,
  closeGaps,
  financeAccepted,
  invoiceReady,
  type ProFinance,
  type ProHandoff,
  type ProPayment,
  type ProQuote,
  type ProRenewal,
  type ProSlice,
} from "../demo/pro-state";
import type { DemoState } from "../demo/state";
import { payPort } from "./payport";

/**
 * The money side of a PRO case (LEDGER 24df): who accepted the quotation,
 * the payable it became in supplier payables, how it was paid, whether
 * the account statement shows it, and the invoice set against both. All
 * pure functions of the demo state. The payable and the payment are READ
 * from payables (the bill, its batch, the statement); nothing is copied
 * into the case that payables could contradict.
 */

/** What the case needs next, so a screen can say it in one line. */
export type MoneyStage = "quote" | "finance" | "handoff" | "payable" |
  "record" | "work" | "invoice" | "check-invoice" | "close" | "closed";

export interface PayableView {
  billId: string;
  /** The bill's number is the case reference. */
  number: string;
  /** The bill's state as payables keeps it ("paid", "declined", ...). */
  state: string;
  /** What payables will pay, in fils (a number, as payables keeps it). */
  total: number;
  billHref: string;
  supplierId: string;
  supplierName: string;
  supplierHref: string;
  /** The firm's payment account: none yet, waiting for a second
   * person, or in force. */
  account: "none" | "waiting" | "ready";
  batch: { id: string; ref: string; state: string; paidOn: string | null;
    href: string } | null;
}

/** The invoice set against the quotation and what was paid. */
export interface InvoiceMatch {
  /** Codes for the screen to say: "differs-quote", "differs-paid",
   * "not-paid", "duplicate". Empty: it matches both. */
  flags: string[];
  /** Invoice total less the quotation total, in fils (negative: less). */
  diffQuote: bigint;
  /** Invoice total less what payables paid, or null before payment. */
  diffPaid: bigint | null;
}

/** The account statement: not paid, waiting, or matched on a date. */
export interface BankView {
  state: "none" | "waiting" | "matched";
  on: string | null;
}

export interface MoneyView {
  accepted: ProQuote | null;
  hr: { by: string; on: string } | null;
  finance: ProFinance | null;
  declinedByFinance: boolean;
  /** Why Finance declined (said to the PRO), or "". */
  financeReason: string;
  days: number | null;
  /** The date the PRO promised the work for, once Finance accepted. */
  promisedBy: string | null;
  handoff: ProHandoff | null;
  payable: PayableView | null;
  payment: ProPayment | null;
  /** The account statement: not paid, waiting, or matched on a date. */
  bank: BankView["state"];
  bankOn: string | null;
  invoice: ProQuote | null;
  invoiceReady: boolean;
  match: InvoiceMatch | null;
  renewed: ProRenewal | null;
  /** Codes of what stops the case closing (closeGaps). */
  gaps: string[];
  stage: MoneyStage;
}

/** Invoice against quotation and payment; a duplicate is another
 * invoice on the same case, or from the same firm for the same words,
 * with the same total. */
export function matchOf(s: ProSlice, inv: ProQuote, quote: ProQuote,
  paid: number | null): InvoiceMatch {
  const flags: string[] = [];
  const diffQuote = inv.total - quote.total;
  const diffPaid = paid === null ? null : inv.total - BigInt(paid);
  if (diffQuote !== 0n) flags.push("differs-quote");
  if (paid === null) flags.push("not-paid");
  else if (diffPaid !== 0n) flags.push("differs-paid");
  const firm = (caseId: string): string | undefined =>
    s.proCases.find((c) => c.id === caseId)?.pro.id;
  const twin = s.proQuotes.some((x) => x.id !== inv.id &&
    x.kind === "invoice" && x.total === inv.total &&
    (x.caseId === inv.caseId || (firm(x.caseId) === firm(inv.caseId) &&
      x.description.trim().toLowerCase() ===
      inv.description.trim().toLowerCase())));
  if (twin) flags.push("duplicate");
  return { flags, diffQuote, diffPaid };
}

export function moneyOf(s: DemoState, caseId: string): MoneyView {
  const accepted = acceptedQuote(s, caseId) ?? null;
  const hrD = accepted === null ? undefined : s.proDecisions[accepted.id];
  const fin = accepted === null ? undefined : s.proFinance[accepted.id];
  const finance = fin?.outcome === "signed-off" ? fin : null;
  const handoff = s.proHandoffs[caseId] ?? null;
  const port = payPort();
  const payable = handoff === null ? null : port.payable(s, handoff);
  const payment = s.proPayments[caseId] ?? null;
  const { state: bank, on: bankOn } = port.bank(s, payable);
  const invoice = [...s.proQuotes].reverse().find((q) =>
    q.caseId === caseId && q.kind === "invoice") ?? null;
  const paidAmt = payable?.state === "paid" ? payable.total : null;
  const match = invoice === null || accepted === null ? null
    : matchOf(s, invoice, accepted, paidAmt);
  const renewed = Object.values(s.proRenewed).find((r) =>
    r.caseId === caseId) ?? null;
  const gaps = closeGaps(s, caseId);
  const has = (step: string): boolean => s.proMoves.some((m) =>
    m.caseId === caseId && m.step === step);
  const days = accepted?.days ?? null;
  const promisedBy = days === null || finance === null ? null
    : addDays(finance.on, days);
  const invoiceDecided = invoice !== null &&
    s.proDecisions[invoice.id] !== undefined;
  const stage: MoneyStage = has("closed") ? "closed"
    : accepted === null ? "quote"
      : !financeAccepted(s, accepted.id) ? "finance"
        : port.on && handoff === null ? "handoff"
          : port.on && payment === null ? (payable?.state === "paid"
            ? "record" : "payable")
            : !has("returned") ? "work"
              : invoice === null ? "invoice"
                : !invoiceDecided ? "check-invoice" : "close";
  return { accepted, hr: hrD === undefined || hrD.outcome !== "signed-off"
    ? null : { by: hrD.by, on: hrD.on }, finance,
  declinedByFinance: fin?.outcome === "declined",
  financeReason: fin?.outcome === "declined" ? fin.reason : "", days,
  promisedBy, handoff,
  payable, payment, bank, bankOn, invoice,
  invoiceReady: invoiceReady(s, caseId), match, renewed, gaps, stage };
}
