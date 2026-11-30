const ID = "7b1e0f84-0000-4000-8000-000000000b01";
const ENT = "7b1e0f84-0000-4000-8000-000000000b02";
const SUP = "7b1e0f84-0000-4000-8000-000000000b03";
const AT = "2026-11-30T08:00:00.000Z";

const supplier = {
  id: SUP, entityId: ENT, name: "Example Software LLC", nameAr: null,
  kind: "company", trn: "100123456700003", country: "AE",
  licenceNo: null, licenceAuthority: null, address: "Dubai",
  bankKind: "ae-iban", bankHint: "AE..4321", bankVersion: 1,
  active: true,
  verification: { state: "verified", method: "portal-screenshot",
    checkedAt: AT },
};

const line = { description: "Annual licence", quantity: "1",
  unitPrice: "1000.00", net: "1000.00", vat: "50.00",
  accountCode: "6120", taxCode: "SR", treatment: "standard" };

const bill = {
  id: ID, entityId: ENT, supplierId: SUP,
  supplierName: "Example Software LLC", kind: "bill", status: "submitted",
  statusWord: "Waiting for sign-off", source: "manual", number: "INV-1",
  issueDate: "2026-11-02", supplyDate: "2026-11-02",
  dueDate: "2026-12-02", currency: "AED", exchangeRate: null,
  lines: [line], stated: { net: "1000.00", vat: "50.00",
    gross: "1050.00" },
  facts: { taxInvoiceHeld: true, paymentMethod: "transfer",
    eInvoiceKept: null },
  poReference: null, readId: null, precedingBillId: null,
  findings: [{ code: "PARTICULARS_MISSING", severity: "warning",
    path: "supplier.address (ER 59(1)(b), DL 79)" }],
  unverified: [{ code: "TEXT_VERSION_ER59_60",
    basis: "Older consolidation of the text", ref: "note 1.1" }],
  duplicates: [], dupOverridden: false,
  match: { status: "no-order-on-file" }, supplierVerified: "verified",
  approvalId: ID, journalId: null, createdAt: AT,
};

const batch = {
  id: ID, entityId: ENT, status: "proposed", total: "1050.00",
  items: [{ billId: ID, supplierId: SUP,
    supplierName: "Example Software LLC", amount: "1050.00",
    live: true }],
  approvalId: ID,
  file: { available: false, reason: "No bank file format is set up." },
  note: "A proposal only: nothing is paid from here.",
};

const ageingBuckets = [
  { bucket: "not-due", amount: "1050.00", bills: 1 },
  { bucket: "1-30", amount: "0.00", bills: 0 },
  { bucket: "31-60", amount: "0.00", bills: 0 },
  { bucket: "61-90", amount: "0.00", bills: 0 },
  { bucket: "over-90", amount: "0.00", bills: 0 },
  { bucket: "no-due-date", amount: "0.00", bills: 0 },
];

const thresholdSettings = { entityId: ENT, windowMonths: 12,
  bankLetter: "1000.00", highTotal: "500.00", smallInvoice: "100.00",
  version: 1, updatedAt: AT };

const readiness = { entityId: ENT, scope: "in", revenue: "1000000.00",
  providerAppointedOn: null, note: null, version: 1, updatedAt: AT,
  flag: { status: "flag-only", label: "Flag only, not computed here",
    band: "unknown", appointBy: null, goLive: null, asOf: "2026-11-30" },
  statement: "A record of what a person entered. It says nothing " +
    "about any authority." };

/** One valid example per slice B response schema. */
export const PAYABLES_EXAMPLES: Record<string, unknown> = {
  SupplierView: supplier,
  SupplierList: { items: [supplier] },
  BankChangeView: { id: ID, supplierId: SUP, status: "requested",
    approvalId: ID },
  VerificationView: { id: ID, outcome: "verified",
    method: "portal-screenshot", checkedAt: AT },
  BillView: bill,
  BillList: { items: [bill] },
  PaymentBatchView: batch,
  PaymentBatchList: { items: [batch] },
  PayablesAgeingView: { entityId: ENT, asOf: "2026-11-30",
    currency: "AED", basis: "Booked bills, stored gross totals.",
    rows: [{ supplierId: SUP, supplierName: "Example Software LLC",
      buckets: ageingBuckets, total: "1050.00" }],
    totals: ageingBuckets, total: "1050.00" },
  ThresholdSettingsView: thresholdSettings,
  ThresholdTestView: { entityId: ENT, asOf: "2026-11-30", computed: true,
    reason: null, settings: thresholdSettings,
    rows: [{ supplierId: SUP, supplierName: "Example Software LLC",
      total: "1050.00", bills: 1, bankLetterOnFile: false,
      flags: ["bank-letter-needed", "high-total"] }],
    note: "Example thresholds, entered by a person." },
  FieldReviewList: { billId: ID, items: [{ fieldKey: "total",
    outcome: "confirmed", note: null, reviewedBy: ID, reviewedAt: AT }],
  unconfirmed: [] },
  EinvoiceReadinessView: readiness,
};
