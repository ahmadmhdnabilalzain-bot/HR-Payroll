import { sampleIban } from "../demo/data/governance";
import type { PayAcct, BankChange, Batch, Bill, StatementLine, Supplier }
  from "./model";

/**
 * The company's payables before anyone acts in the demo: five suppliers,
 * a handful of SETTLED bills and one paid batch with its statement line. All
 * names, numbers and accounts are fictional (the accounts are in the
 * demo's fake range, with correct check digits). Everything here is
 * already decided, so no one has a sign-off waiting at the start and the
 * untouched demo's Home, bell and counts are unchanged.
 *
 * The seed is code, not state, so the start state stays plain data (it
 * is saved and compared as JSON). The finance seats' staff ids are in
 * the roster (demo/seats.ts).
 */
const MAKER = "emp-027";
const CHECKER = "emp-026";

const sup = (n: number, name: string, nameAr: string, trn: string,
  address: string): Supplier => ({ id: `sup-s${n}`, name, nameAr, trn,
  address, by: MAKER, on: "2026-08-03" });

export const SEED_SUPPLIERS: readonly Supplier[] = [
  sup(1, "Gulf Peak Technology Trading LLC",
    "الخليج بيك لتجارة التقنية ذ.م.م", "100234567800003",
    "Office 1204, Business Tower, Khalifa Street"),
  sup(2, "Al Noor Auto Garage LLC", "ورشة النور للسيارات ذ.م.م",
    "100456789000003", "Industrial Area 4, Mussafah"),
  sup(3, "Desert Rose Stationery Trading",
    "ديزرت روز لتجارة القرطاسية", "100567890100003",
    "Shop 12, Hamdan Street"),
  sup(4, "Cloudline Software FZ-LLC", "كلاودلاين للبرمجيات", "100789012300003",
    "Unit 5, Tech Park"),
  sup(5, "Tamkeen Training Institute", "معهد تمكين للتدريب",
    "100890123400003", "Floor 3, Training Centre, Al Reem"),
];

const acct = (n: number, name: string): PayAcct =>
  ({ iban: sampleIban(n), bankName: name });

const change = (n: number, supplierId: string, b: PayAcct,
  state: BankChange["state"], on: string, reason: string): BankChange =>
  ({ id: `chg-s${n}`, supplierId, acct: b, reason, by: MAKER, on, state,
    decidedBy: CHECKER, decidedOn: on, declineReason: "" });

export const SEED_CHANGES: readonly BankChange[] = [
  change(1, "sup-s1", acct(11, "Sample Commercial A"), "signed-off",
    "2026-08-04", "Account letter received with the supplier form."),
  change(2, "sup-s2", acct(12, "Sample Commercial B"), "signed-off",
    "2026-08-04", "Account letter received with the supplier form."),
  change(3, "sup-s3", acct(13, "Sample Commercial A"), "signed-off",
    "2026-08-05", "Account letter received with the supplier form."),
  change(4, "sup-s4", acct(14, "Sample Commercial C"), "signed-off",
    "2026-08-05", "Account letter received with the supplier form."),
  change(5, "sup-s5", acct(15, "Sample Commercial B"), "signed-off",
    "2026-08-06", "Account letter received with the supplier form."),
  change(6, "sup-s2", acct(16, "Sample Commercial C"), "declined",
    "2026-09-18", "Supplier asked by phone; no letter. Declined."),
];

const bill = (n: number, supplierId: string, number: string,
  issue: string, due: string, desc: string, account: string,
  net: number, vat: number, state: Bill["state"]): Bill => ({
  id: `bill-s${n}`, supplierId, number, issueDate: issue, dueDate: due,
  lines: [{ id: `bill-s${n}-l1`, description: desc, net, vat, account,
    taxCode: "SR" }], printedTotal: null, state, source: "hand",
  fromDraft: null, fileHash: null, dupReason: "", by: MAKER, on: issue,
  submittedBy: state === "draft" ? null : MAKER,
  decidedBy: state === "draft" ? null : CHECKER,
  decidedOn: state === "draft" ? null : issue, decideReason: "" });

export const SEED_BILLS: readonly Bill[] = [
  bill(1, "sup-s1", "GP-2026-0388", "2026-09-14", "2026-10-14",
    "Laptop docking stations", "6110", 320_000, 16_000, "booked"),
  bill(2, "sup-s2", "AN-77102", "2026-09-22", "2026-10-22",
    "Fuel card top-up", "6210", 180_000, 9_000, "booked"),
  bill(3, "sup-s5", "TT-2026-221", "2026-10-05", "2026-10-15",
    "Staff safety training course", "5430", 450_000, 22_500, "booked"),
  bill(4, "sup-s4", "CL-88107", "2026-10-12", "2026-11-12",
    "Annual software licences", "6120", 1_200_000, 60_000, "booked"),
  { ...bill(5, "sup-s3", "DR-5421", "2026-10-02", "2026-11-02",
    "Printing supplies", "6110", 95_000, 4_750, "declined"),
  decideReason: "The invoice names another company as the customer." },
  { ...bill(6, "sup-s1", "GP-2026-0415", "2026-10-20", "2026-11-20",
    "Network switch", "6110", 210_000, 10_500, "draft"),
  lines: [{ id: "bill-s6-l1", description: "Network switch", net: 210_000,
    vat: 10_500, account: "6110", taxCode: "UND" }] },
];

const batch = (n: number, billIds: string[], state: Batch["state"],
  on: string): Batch => ({ id: `batch-s${n}`,
  ref: `PB-${String(n).padStart(4, "0")}`, billIds, state, by: MAKER, on,
  decidedBy: CHECKER, decidedOn: on, decideReason: "",
  paidBy: state === "paid" ? CHECKER : null,
  paidOn: state === "paid" ? "2026-10-12" : null });

export const SEED_BATCHES: readonly Batch[] = [
  batch(1, ["bill-s1", "bill-s2"], "paid", "2026-10-10"),
  batch(2, ["bill-s3"], "signed-off", "2026-10-22"),
];

export const SEED_STATEMENT: readonly StatementLine[] = [
  { id: "stm-s1", date: "2026-10-12", text: "Transfer PB-0001",
    amount: 525_000, by: CHECKER },
  { id: "stm-s2", date: "2026-10-13", text: "Account charge, transfer fee",
    amount: 1_500, by: CHECKER },
];
