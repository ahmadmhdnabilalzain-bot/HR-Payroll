/**
 * The supplier extras' steps (FIN-025, LEDGER 24dm). Plain numbers only
 * (whole minor units, never a float): the books log is saved as JSON, so
 * no bigint travels in it. Events carry no seq, by or on (books/types.ts
 * adds them).
 */

/** The currency of a foreign bill: three capitals, never AED. */
export type FxCurrency = string;

export interface FxLine {
  id: string;
  description: string;
  /** Net of the line, foreign minor units (cents). */
  foreign: number;
  /** The VAT printed on the document for this line, AED fils. */
  vat: number;
  /** Chart account code of the expense. */
  account: string;
}

/** A bill snapshot a credit note against a payables bill keeps, so the
 * note stands alone (the postings read the log only). */
export interface ApBase {
  supplierName: string;
  number: string;
  gross: number;
  vat: number;
  /** Net by expense account. */
  accounts: { account: string; net: number }[];
  /** What was still owed when the note was made, AED fils. */
  remaining: number;
}

export type PayxEvent =
  /** A foreign-currency supplier bill, with the client's own rate. */
  | { kind: "payx-fx-bill"; id: string; supplierId: string;
    supplierName: string; number: string; issueDate: string;
    dueDate: string; currency: FxCurrency;
    /** AED per one unit, scaled by 1,000,000. */
    rate: number; rateSource: string; rateDate: string; lines: FxLine[] }
  /** A second person signs the bill off (it posts) or declines it. */
  | { kind: "payx-fx-decide"; id: string; verdict: "sign" | "decline";
    reason: string }
  /** A payment of part or all of a foreign bill, at its own rate. */
  | { kind: "payx-fx-pay"; id: string; billId: string; foreign: number;
    rate: number; rateSource: string; rateDate: string; paidOn: string }
  /** A credit note against a bill: `of` says which kind of bill. For an
   * fx bill `amount` is foreign net minor units; for a payables bill it
   * is AED gross fils and `base` is the bill's snapshot. */
  | { kind: "payx-credit"; id: string; of: "fx" | "ap"; billId: string;
    number: string; date: string; amount: number; reason: string;
    base: ApBase | null }
  | { kind: "payx-credit-decide"; id: string; verdict: "sign" | "decline";
    reason: string }
  /** A payment file was made from a signed-off batch (for the trail). */
  | { kind: "payx-file"; batchRef: string; layout: string };
