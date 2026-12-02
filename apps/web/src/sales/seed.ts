import type {
  Customer,
  DocLine,
  Invoice,
  Quote,
  Receipt,
  StatementLine,
  VoidInfo,
} from "./model";

/**
 * The company's sales before anyone acts in the demo: four customers,
 * two settled quotes, four invoices from before the ledger's window
 * (one paid, one open, one part-paid, one voided with its credit note),
 * two receipts and one statement line. All names and references are
 * fictional. Everything is settled, so no one has a sign-off waiting
 * and the untouched demo's Home, bell and counts are unchanged; they
 * are opening history, in the books only as the demo opening journals
 * (postings.ts, `salesOpening`). The open ones show in the aged
 * receivables, whose total is the 1310 balance.
 *
 * The seed is code, not state, so the start state stays plain data.
 */
const MAKER = "emp-027";
const CHECKER = "emp-026";

const cust = (n: number, name: string, nameAr: string, trn: string,
  terms: number, contact: string): Customer => ({ id: `cust-s${n}`, name,
  nameAr, trn, terms, contact, by: MAKER, on: "2026-08-03" });

export const SEED_CUSTOMERS: readonly Customer[] = [
  cust(1, "Al Manara Logistics LLC", "المنارة للخدمات اللوجستية ذ.م.م",
    "100345678900003", 30, "accounts@almanara.example"),
  cust(2, "Sahra Hospitality Group", "مجموعة صحراء للضيافة",
    "100456789100003", 30, "Rana Khoury, finance"),
  cust(3, "Bayt Al Hikma Schools", "مدارس بيت الحكمة", "100567891200003",
    14, "payables@bayt-hikma.example"),
  cust(4, "Qamar Retail Trading", "قمر لتجارة التجزئة", "", 45,
    "Omar Saleh"),
];

const line = (doc: string, n: number, description: string, qty: number,
  unitPrice: number, taxCode: DocLine["taxCode"] = "SR"): DocLine =>
  ({ id: `${doc}-l${n}`, description, qty, unitPrice, taxCode });

export const SEED_QUOTES: readonly Quote[] = [
  { id: "quote-s1", number: "QT-0001", customerId: "cust-s1",
    date: "2026-08-04", lines: [
      line("quote-s1", 1, "Payroll outsourcing service, August", 1,
        1_200_000),
      line("quote-s1", 2, "Payslip printing", 50, 1_000)],
    state: "accepted", by: MAKER, on: "2026-08-04", sentBy: MAKER,
    sentOn: "2026-08-04", decidedBy: MAKER, decidedOn: "2026-08-07",
    note: "The customer wrote back to accept.", invoiceId: "inv-s1" },
  { id: "quote-s2", number: "QT-0002", customerId: "cust-s4",
    date: "2026-09-02", lines: [
      line("quote-s2", 1, "Shift rota set-up", 1, 800_000)],
    state: "declined", by: MAKER, on: "2026-09-02", sentBy: MAKER,
    sentOn: "2026-09-02", decidedBy: MAKER, decidedOn: "2026-09-09",
    note: "The customer chose to wait until next year.", invoiceId: null },
];

const inv = (n: number, customerId: string, date: string, terms: number,
  lines: DocLine[], quoteId: string | null = null): Invoice => ({
  id: `inv-s${n}`, number: `INV-${String(n).padStart(4, "0")}`,
  customerId, date, terms, lines, state: "issued", by: MAKER, on: date,
  submittedBy: MAKER, signedBy: CHECKER, signedOn: date, returnReason: "",
  dupReason: "", quoteId });

export const SEED_INVOICES: readonly Invoice[] = [
  inv(1, "cust-s1", "2026-08-10", 30, [
    line("inv-s1", 1, "Payroll outsourcing service, August", 1, 1_200_000),
    line("inv-s1", 2, "Payslip printing", 50, 1_000)], "quote-s1"),
  inv(2, "cust-s2", "2026-08-25", 30, [
    line("inv-s2", 1, "Training workshop", 3, 450_000)]),
  inv(3, "cust-s3", "2026-09-15", 14, [
    line("inv-s3", 1, "Software subscription, annual", 1, 2_400_000),
    line("inv-s3", 2, "Advisory work for a client abroad", 1, 300_000,
      "ZR")]),
  inv(4, "cust-s1", "2026-09-20", 30, [
    line("inv-s4", 1, "Consulting day", 2, 350_000)]),
];

/** The seeded void: INV-0004 was credited in full (CN-0001). */
export const SEED_VOIDS: Readonly<Record<string, VoidInfo>> = {
  "inv-s4": { reason: "Billed twice for the same consulting days.",
    by: MAKER, on: "2026-09-22", date: "2026-09-22", creditNo: "CN-0001",
    state: "done", decidedBy: CHECKER, decidedOn: "2026-09-22",
    decideReason: "" },
};

export const SEED_RECEIPTS: readonly Receipt[] = [
  { id: "rcpt-s1", ref: "RC-0001", date: "2026-09-05", method: "transfer",
    reference: "ALM-55021", allocs: [{ invoiceId: "inv-s1",
      amount: 1_312_500 }], by: MAKER, on: "2026-09-05", reversal: null },
  { id: "rcpt-s2", ref: "RC-0002", date: "2026-09-28", method: "cheque",
    reference: "CHQ-004417", allocs: [{ invoiceId: "inv-s3",
      amount: 1_000_000 }], by: MAKER, on: "2026-09-28", reversal: null },
];

export const SEED_STATEMENT: readonly StatementLine[] = [
  { id: "sst-s1", date: "2026-09-06", text: "Incoming transfer ALM-55021",
    amount: 1_312_500, by: CHECKER },
  { id: "sst-s2", date: "2026-09-30", text: "Refund of account charge",
    amount: 1_500, by: CHECKER },
];

/** How many invoice numbers and credit notes the seed has used. */
export const SEED_INV_NUMBERS = SEED_INVOICES.length;
export const SEED_CN_NUMBERS = Object.keys(SEED_VOIDS).length;

/** Every id the seed holds: opening history, posted only as the demo
 * opening (postings.ts, `salesOpening`). */
export const SEEDED_IDS: ReadonlySet<string> = new Set([
  ...SEED_INVOICES.map((x) => x.id), ...SEED_RECEIPTS.map((x) => x.id)]);
