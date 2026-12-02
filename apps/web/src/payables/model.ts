/**
 * Payables in the demo: suppliers, supplier bills, payment batches and
 * the account statement lines that confirm a payment. Plain data and pure
 * functions, so the rules are tested without a screen.
 *
 * Money is whole fils in an integer (never a float): amounts are
 * checked to be safe integers on the way in, and every sum is a sum of
 * integers. The engine's ledger and VAT helpers take bigint; the
 * conversion is in vat.ts and events.ts.
 *
 * Nothing here moves money. A bill is booked for payment, a batch is a
 * proposal until a second person signs it off, and "Mark as paid"
 * records that a payment was made. It posts no journal:
 * the ledger reads the events in events.ts.
 */
export type Fils = number;

/** The most a single amount may be: 10 billion AED in fils. */
export const MAX_FILS = 1_000_000_000_000;

export const isFils = (n: unknown): n is Fils => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= MAX_FILS;

/** The tax codes a bill line may carry (the company's code table). */
export const TAX_CODES = ["SR", "ZR", "EX", "OOS", "UND"] as const;
export type TaxCode = (typeof TAX_CODES)[number];

export interface PayAcct {
  /** AE and 21 digits, spaces removed, capitals. */
  iban: string;
  bankName: string;
}

export interface Supplier {
  id: string;
  name: string;
  nameAr: string;
  /** 15 digits, or "" when the supplier gave none. */
  trn: string;
  address: string;
  by: string;
  on: string;
}

/** A supplier's editable fields (the payment account has its own path). */
export type SupplierFields = Pick<Supplier, "name" | "nameAr" | "trn" |
  "address">;

export type ChangeState = "waiting" | "signed-off" | "declined";

/**
 * One request to set or change a supplier's payment account. The detail in
 * force is the latest signed-off one. Nobody signs off their own.
 */
export interface BankChange {
  id: string;
  supplierId: string;
  acct: PayAcct;
  reason: string;
  by: string;
  on: string;
  state: ChangeState;
  decidedBy: string | null;
  decidedOn: string | null;
  /** Why it was declined; "" when signed off or not yet decided. */
  declineReason: string;
}

export interface BillLine {
  id: string;
  description: string;
  /** Net of the line, in fils. */
  net: Fils;
  /** The tax shown on the document for this line; null: not entered. */
  vat: Fils | null;
  /** Chart account code ("6120"), or "" until coded. */
  account: string;
  taxCode: TaxCode;
}

/** draft, waiting for sign-off, booked, paid, declined. */
export type BillState = "draft" | "waiting" | "booked" | "paid" |
  "declined";

export interface Bill {
  id: string;
  supplierId: string;
  number: string;
  issueDate: string;
  dueDate: string;
  lines: BillLine[];
  /** The total printed on the document, when the person typed it. */
  printedTotal: Fils | null;
  state: BillState;
  source: "hand" | "reading";
  /** The document-reader draft this bill began from. */
  fromDraft: string | null;
  /** SHA-256 of the file the reading came from, for the file check. */
  fileHash: string | null;
  /** Why a likely duplicate was let through. */
  dupReason: string;
  by: string;
  on: string;
  submittedBy: string | null;
  decidedBy: string | null;
  decidedOn: string | null;
  decideReason: string;
}

export type BatchState = "waiting" | "signed-off" | "declined" | "paid";

export interface Batch {
  id: string;
  /** "PB-0001": the reference a account statement line carries. */
  ref: string;
  billIds: string[];
  state: BatchState;
  by: string;
  on: string;
  decidedBy: string | null;
  decidedOn: string | null;
  decideReason: string;
  paidBy: string | null;
  paidOn: string | null;
  /** The payment account of each supplier (by IBAN) when the batch was
   * signed off; payment stops if one has changed since (LEDGER 24bq).
   * Absent on a batch signed off before this was kept. */
  signedAccts?: Record<string, string>;
}

/** A debit line as the account statement shows it. */
export interface StatementLine {
  id: string;
  date: string;
  text: string;
  amount: Fils;
  by: string;
}

export interface PayablesSlice {
  payables: PayablesState;
}

export interface PayablesState {
  suppliers: Supplier[];
  edits: Record<string, SupplierFields>;
  changes: BankChange[];
  bills: Bill[];
  batches: Batch[];
  statement: StatementLine[];
  /** Counters, made in the reducer so a StrictMode replay is sound. */
  next: { supplier: number; change: number; bill: number; line: number;
    batch: number; stmt: number };
}

export const PAYABLES_INITIAL: PayablesState = {
  suppliers: [], edits: {}, changes: [], bills: [], batches: [],
  statement: [],
  next: { supplier: 1, change: 1, bill: 1, line: 1, batch: 1, stmt: 1 },
};

/** The state's own view with the seeded rows in front. */
export interface World {
  suppliers: Supplier[];
  changes: BankChange[];
  bills: Bill[];
  batches: Batch[];
  statement: StatementLine[];
}
