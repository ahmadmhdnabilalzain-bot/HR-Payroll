/**
 * Sales invoicing in the demo: customers, quotes, sales invoices,
 * receipts and the account statement lines that confirm a receipt.
 * Plain data and pure functions, so the rules are tested without a
 * screen.
 *
 * Money is whole fils in an integer (never a float); the ledger's
 * journals take bigint, and postings.ts converts. Nothing here sends a
 * document anywhere: an invoice is issued when a second person signs
 * it off, and a printed invoice is a layout for the company's records.
 */
export type Fils = number;

/** The most a single amount may be: 10 billion AED in fils. */
export const MAX_FILS = 1_000_000_000_000;

export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

/** The tax codes a sales line may carry. */
export const TAX_CODES = ["SR", "ZR", "EX", "OOS"] as const;
export type TaxCode = (typeof TAX_CODES)[number];

/** The most units a line may hold (whole units). */
export const MAX_QTY = 100_000;
/** Payment terms in days: 0 (on receipt) to 365. */
export const MAX_TERMS = 365;

export interface Customer {
  id: string;
  name: string;
  nameAr: string;
  /** 15 digits, or "" when the customer gave none. */
  trn: string;
  /** Days from the invoice date to its due date. */
  terms: number;
  /** A person or a mailbox to write to. */
  contact: string;
  by: string;
  on: string;
}

export type CustomerFields = Pick<Customer, "name" | "nameAr" | "trn" |
  "terms" | "contact">;

/** One line of a quote or an invoice. Its VAT is worked out, never typed. */
export interface DocLine {
  id: string;
  description: string;
  /** Whole units. */
  qty: number;
  unitPrice: Fils;
  taxCode: TaxCode;
}

export type QuoteState = "draft" | "sent" | "accepted" | "declined";

export interface Quote {
  id: string;
  /** "QT-0003", given when the quote is started. */
  number: string;
  customerId: string;
  date: string;
  lines: DocLine[];
  state: QuoteState;
  by: string;
  on: string;
  sentBy: string | null;
  sentOn: string | null;
  /** Who recorded the customer's answer, and what they said. */
  decidedBy: string | null;
  decidedOn: string | null;
  note: string;
  /** The draft invoice this quote became (once). */
  invoiceId: string | null;
}

/** draft, waiting for sign-off, issued (booked). Void is in `voids`. */
export type InvoiceState = "draft" | "waiting" | "issued";

/** What the lists show: the stored state, or how much is received. */
export type Shown = InvoiceState | "part-paid" | "paid" | "void" |
  "cn-waiting";

/**
 * A credit note's state. An issued invoice's credit note is raised
 * ("waiting"), then a second person signs it off ("done", posted with its
 * number) or declines it ("declined", the invoice unchanged). A draft set
 * aside is "done" at once: it posts nothing.
 */
export type VoidState = "waiting" | "declined" | "done";

/** A voided invoice, or a credit note waiting for its sign-off. */
export interface VoidInfo {
  reason: string;
  /** Who raised it. */
  by: string;
  on: string;
  /** The credit note's date (the issued invoice's reversal). */
  date: string;
  /** "CN-0002" once signed off; "" for a draft set aside or a waiting
   * or declined credit note. */
  creditNo: string;
  state: VoidState;
  /** Who signed it off or declined it, and when, and why when declined. */
  decidedBy: string | null;
  decidedOn: string | null;
  decideReason: string;
}

export interface Invoice {
  id: string;
  /** "INV-0005": gapless, given at issue; "" before. */
  number: string;
  customerId: string;
  date: string;
  /** The customer's terms when the invoice was saved. */
  terms: number;
  lines: DocLine[];
  state: InvoiceState;
  by: string;
  on: string;
  submittedBy: string | null;
  signedBy: string | null;
  signedOn: string | null;
  /** Why the last sign-off sent it back to draft. */
  returnReason: string;
  /** Why a likely duplicate was let through. */
  dupReason: string;
  quoteId: string | null;
}

export const METHODS = ["transfer", "cheque", "card", "cash"] as const;
export type Method = (typeof METHODS)[number];

export interface Alloc {
  invoiceId: string;
  amount: Fils;
}

/** A receipt taken back: a reversing journal of its own, on its own date.
 * The receipt stays in the books as reversed. */
export interface Reversal {
  by: string;
  on: string;
  /** The day the reversing journal is dated. */
  date: string;
}

export interface Receipt {
  id: string;
  /** "RC-0003". */
  ref: string;
  date: string;
  method: Method;
  /** The payer's own reference, as the statement will carry it. */
  reference: string;
  allocs: Alloc[];
  by: string;
  on: string;
  /** Set when the receipt is reversed; never deleted once it posts. */
  reversal: Reversal | null;
}

/** A credit line as the account statement shows it. */
export interface StatementLine {
  id: string;
  date: string;
  text: string;
  amount: Fils;
  by: string;
}

export interface SalesSlice {
  sales: SalesState;
}

export interface SalesState {
  customers: Customer[];
  edits: Record<string, CustomerFields>;
  quotes: Quote[];
  invoices: Invoice[];
  /** Voids and credit notes by invoice id (seeded or made in the demo). */
  voids: Record<string, VoidInfo>;
  receipts: Receipt[];
  statement: StatementLine[];
  /** Counters, made in the reducer so a StrictMode replay is sound. */
  next: { customer: number; quote: number; invoice: number;
    invNo: number; cnNo: number; receipt: number; stmt: number };
}

export const SALES_INITIAL: SalesState = {
  customers: [], edits: {}, quotes: [], invoices: [], voids: {},
  receipts: [], statement: [],
  next: { customer: 1, quote: 1, invoice: 1, invNo: 1, cnNo: 1,
    receipt: 1, stmt: 1 },
};

/** An invoice as the screens read it: void and paid worked out. */
export interface InvoiceView extends Invoice {
  void: VoidInfo | null;
  shown: Shown;
  dueDate: string;
  total: Fils;
  received: Fils;
  owed: Fils;
  /** A credit note waiting for sign-off, or declined; `void` is only the
   * posted voids. */
  pendingVoid: VoidInfo | null;
}

/** The state's own view with the seeded rows in front. */
export interface World {
  customers: Customer[];
  quotes: Quote[];
  invoices: InvoiceView[];
  receipts: Receipt[];
  statement: StatementLine[];
}

/** "INV-0005" from 5. */
export const docNo = (series: string, n: number): string =>
  `${series}-${String(n).padStart(4, "0")}`;
