import { TAX_NOT_ADVICE, TRN_FORMAT_NOTE } from "./statements";

const X = (n: string) => `00000000-0000-4000-8000-0000000012${n}`;
export const TAX_IDS = {
  category: X("01"),
  document: X("02"),
  vatReturn: X("03"),
  worksheet: X("04"),
  einvoice: X("05"),
  expenseCategory: X("06"),
} as const;
const I = TAX_IDS;

const category = {
  id: I.category, code: "std-sales", name: "Standard sales",
  nameAr: null, treatment: "standard", direction: "sale",
  status: "active", inUse: false,
};

const profile = {
  version: 1, legalName: "Sample Trading LLC", legalNameAr: null,
  trn: "100000000000003", vatRegisteredFrom: "2025-01-01",
  firstPeriodStart: "2026-01-01", periodMonths: 3,
  defaultEmirate: "DU", taxGroupMember: false,
  tradeLicenceNumber: null, einvoicingTin: null,
  lastAccountingPeriodEnd: "2025-12-31",
  lastAccountingPeriodRevenue: "2000000.00", holidays: [],
  expenseCategoryMap: [{ expenseCategoryId: I.expenseCategory,
    taxCategoryId: I.category }],
  tin: "1000000000", trnNote: TRN_FORMAT_NOTE, note: TAX_NOT_ADVICE,
};

const param = {
  packId: "ae-vat", packVersion: "2026-11-26",
  key: "vatRounding", value: "HALF_UP", status: "convention",
  sourceNote: "Engine convention", sourceUrl: null,
};

const document = {
  id: I.document, direction: "sale", kind: "tax-invoice",
  documentNumber: "INV-1001", issueDate: "2026-08-10",
  taxDate: "2026-08-10", counterpartyName: "Buyer Trading LLC",
  counterpartyTrn: "100000000000011", categoryId: I.category,
  emirate: "DU", net: "1000.00", vat: "50.00", claimedVat: null,
  originalDocumentNumber: null, creditReason: null,
  correctsPeriodStart: null, originalCurrency: null, exchangeRate: null,
  description: null, treatment: "standard", source: "manual",
  sourceRef: null, status: "active", findings: [],
  counterpartyTin: "1000000000", createdAt: "2026-08-10T08:00:00Z",
  voidNote: null,
};

/** One valid example per Plan 12 response schema. */
export const TAX_EXAMPLES: Readonly<Record<string, unknown>> = {
  VatDocument: document,
  VatDocumentList: { items: [document] },
  DocumentFinding: { code: "VAT_WITHOUT_TRN", severity: "warning",
    message: "VAT is entered but the counterparty has no TRN" },
  ExpenseImportResult: { created: 1, existing: 0, skipped: [],
    flagged: 0 },
  TrnCheck: { valid: true, problems: [], tin: "1000000000",
    participantId: { scheme: "scheme", id: "1000000000" },
    note: TRN_FORMAT_NOTE },
  TaxCategory: category,
  TaxCategoryList: { items: [category] },
  TaxProfile: profile,
  ParamView: param,
  TaxParameters: { asOf: "2026-11-26", params: [param],
    note: TAX_NOT_ADVICE },
};
