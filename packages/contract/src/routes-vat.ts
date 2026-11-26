import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";
import {
  TaxCategory,
  TaxCategoryCreate,
  TaxCategoryList,
  TaxCategoryUpdate,
} from "./tax/categories";
import {
  ExpenseImportRequest,
  ExpenseImportResult,
  TrnCheck,
  TrnCheckRequest,
  VatDocument,
  VatDocumentInput,
  VatDocumentList,
  VatDocumentQuery,
  VatDocumentUpdate,
  VatDocumentVoid,
} from "./tax/ledger";
import {
  EmployeeExpenseAssessmentPut,
  EmployeeExpenseAssessmentView,
  EmployeeExpenseCatalogue,
} from "./tax/employee-expense";
import {
  CtWorksheet,
  CtWorksheetCreate,
  CtWorksheetList,
  CtWorksheetUpdate,
} from "./tax/corporate-tax";
import {
  EinvoicingReadiness,
  ReadinessPut,
} from "./tax/einvoicing-readiness";
import {
  EInvoice,
  EInvoiceDraft,
  EInvoiceList,
  EInvoiceQuery,
  SendHeaders,
  SyncResult,
} from "./tax/einvoice";
import {
  CreatePurchaseRequest,
  MatchRequest,
  MatchSuggestions,
} from "./tax/einvoice-match";
import { TaxParameters } from "./tax/parameters";
import {
  DocumentRegister,
  ExportQuery,
  MarkFiled,
  UploadChecklist,
  Vat201Export,
  VatPeriodList,
  VatPeriodQuery,
  VatReturn,
  VatReturnCompute,
  VatReturnInputs,
} from "./tax/returns";
import { TaxProfile, TaxProfileUpdate } from "./tax/profile";

const one = { params: IdParams };

/** Task 6: parameters, the company tax profile and VAT categories. */
const SETUP: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getVatParameters", method: "GET",
    path: "/v1/vat/parameters", response: TaxParameters }),
  ten(PAYROLL, { id: "getTaxProfile", method: "GET",
    path: "/v1/tax-profile", response: TaxProfile }),
  ten(OWNER, { id: "putTaxProfile", method: "PUT",
    path: "/v1/tax-profile", body: TaxProfileUpdate,
    response: TaxProfile, mfa: true }),
  ten(PAYROLL, { id: "listTaxCategories", method: "GET",
    path: "/v1/tax-categories", response: TaxCategoryList }),
  ten(PAYROLL, { id: "createTaxCategory", method: "POST",
    path: "/v1/tax-categories", body: TaxCategoryCreate,
    response: TaxCategory, status: 201 }),
  ten(PAYROLL, { id: "updateTaxCategory", method: "PATCH",
    path: "/v1/tax-categories/{id}", ...one, body: TaxCategoryUpdate,
    response: TaxCategory }),
];

/** Task 7: the VAT ledger, expense import and TRN checks. */
const LEDGER: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listVatDocuments", method: "GET",
    path: "/v1/vat/documents", query: VatDocumentQuery,
    response: VatDocumentList }),
  ten(PAYROLL, { id: "createVatDocument", method: "POST",
    path: "/v1/vat/documents", body: VatDocumentInput,
    response: VatDocument, status: 201 }),
  ten(PAYROLL, { id: "getVatDocument", method: "GET",
    path: "/v1/vat/documents/{id}", ...one, response: VatDocument }),
  ten(PAYROLL, { id: "updateVatDocument", method: "PATCH",
    path: "/v1/vat/documents/{id}", ...one, body: VatDocumentUpdate,
    response: VatDocument }),
  ten(PAYROLL, { id: "voidVatDocument", method: "POST",
    path: "/v1/vat/documents/{id}/void", ...one, body: VatDocumentVoid,
    response: VatDocument }),
  ten(PAYROLL, { id: "importExpenseVat", method: "POST",
    path: "/v1/vat/documents/import-expenses",
    body: ExpenseImportRequest, response: ExpenseImportResult }),
  ten(PAYROLL, { id: "checkTrn", method: "POST",
    path: "/v1/vat/trn-check", body: TrnCheckRequest,
    response: TrnCheck }),
];

/** Task 8: Decision 17 conditions on purchase documents. */
const DEC17: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listEmployeeExpenseCases", method: "GET",
    path: "/v1/vat/employee-expense-cases",
    response: EmployeeExpenseCatalogue }),
  ten(PAYROLL, { id: "getEmployeeExpenseAssessment", method: "GET",
    path: "/v1/vat/documents/{id}/employee-expense", ...one,
    response: EmployeeExpenseAssessmentView }),
  ten(PAYROLL, { id: "putEmployeeExpenseAssessment", method: "PUT",
    path: "/v1/vat/documents/{id}/employee-expense", ...one,
    body: EmployeeExpenseAssessmentPut,
    response: EmployeeExpenseAssessmentView }),
];

const csv = "text/csv-optional" as const;

/** Task 9: periods, returns, exports and the upload checklist. */
const RETURNS: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listVatPeriods", method: "GET",
    path: "/v1/vat/periods", query: VatPeriodQuery,
    response: VatPeriodList }),
  ten(PAYROLL, { id: "computeVatReturn", method: "POST",
    path: "/v1/vat/returns", body: VatReturnCompute,
    response: VatReturn }),
  ten(PAYROLL, { id: "getVatReturn", method: "GET",
    path: "/v1/vat/returns/{id}", ...one, response: VatReturn }),
  ten(PAYROLL, { id: "putVatReturnInputs", method: "PUT",
    path: "/v1/vat/returns/{id}/inputs", ...one, body: VatReturnInputs,
    response: VatReturn }),
  ten(PAYROLL, { id: "getVatReturnChecklist", method: "GET",
    path: "/v1/vat/returns/{id}/checklist", ...one,
    response: UploadChecklist }),
  ten(OWNER, { id: "markVatReturnFiled", method: "POST",
    path: "/v1/vat/returns/{id}/mark-filed", ...one, body: MarkFiled,
    response: VatReturn, mfa: true }),
  ten(PAYROLL, { id: "exportVatReturn", method: "GET",
    path: "/v1/vat/returns/{id}/export", ...one, query: ExportQuery,
    response: Vat201Export, mfa: true, contentType: csv }),
  ten(PAYROLL, { id: "exportVatReturnDocuments", method: "GET",
    path: "/v1/vat/returns/{id}/documents", ...one, query: ExportQuery,
    response: DocumentRegister, mfa: true, contentType: csv }),
];

/** Task 10: corporate tax worksheets. */
const CT: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listCtWorksheets", method: "GET",
    path: "/v1/corporate-tax/worksheets", response: CtWorksheetList }),
  ten(PAYROLL, { id: "createCtWorksheet", method: "POST",
    path: "/v1/corporate-tax/worksheets", body: CtWorksheetCreate,
    response: CtWorksheet, status: 201 }),
  ten(PAYROLL, { id: "getCtWorksheet", method: "GET",
    path: "/v1/corporate-tax/worksheets/{id}", ...one,
    response: CtWorksheet }),
  ten(PAYROLL, { id: "updateCtWorksheet", method: "PUT",
    path: "/v1/corporate-tax/worksheets/{id}", ...one,
    body: CtWorksheetUpdate, response: CtWorksheet }),
  ten(OWNER, { id: "finaliseCtWorksheet", method: "POST",
    path: "/v1/corporate-tax/worksheets/{id}/finalise", ...one,
    response: CtWorksheet, mfa: true }),
];

/** Task 11: the e-invoicing readiness tracker. */
const READINESS: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getEinvoicingReadiness", method: "GET",
    path: "/v1/einvoicing/readiness", response: EinvoicingReadiness }),
  ten(OWNER, { id: "putEinvoicingReadiness", method: "PUT",
    path: "/v1/einvoicing/readiness", body: ReadinessPut,
    response: EinvoicingReadiness }),
];

/** Task 12: e-invoices through the accredited provider port. */
const EINVOICES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listEinvoices", method: "GET",
    path: "/v1/einvoices", query: EInvoiceQuery, response: EInvoiceList }),
  ten(PAYROLL, { id: "createOutboundEinvoice", method: "POST",
    path: "/v1/einvoices", body: EInvoiceDraft, response: EInvoice,
    status: 201 }),
  ten(PAYROLL, { id: "getEinvoice", method: "GET",
    path: "/v1/einvoices/{id}", ...one, response: EInvoice }),
  ten(PAYROLL, { id: "sendEinvoice", method: "POST",
    path: "/v1/einvoices/{id}/send", ...one, headers: SendHeaders,
    response: EInvoice }),
  ten(PAYROLL, { id: "syncEinvoices", method: "POST",
    path: "/v1/einvoices/sync", response: SyncResult }),
];

/** Task 13: matching received e-invoices to purchases. */
const MATCHING: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getEinvoiceMatchSuggestions", method: "GET",
    path: "/v1/einvoices/{id}/match-suggestions", ...one,
    response: MatchSuggestions }),
  ten(PAYROLL, { id: "matchEinvoice", method: "POST",
    path: "/v1/einvoices/{id}/match", ...one, body: MatchRequest,
    response: EInvoice }),
  ten(PAYROLL, { id: "unmatchEinvoice", method: "POST",
    path: "/v1/einvoices/{id}/unmatch", ...one, response: EInvoice }),
  ten(PAYROLL, { id: "createPurchaseFromEinvoice", method: "POST",
    path: "/v1/einvoices/{id}/create-purchase", ...one,
    body: CreatePurchaseRequest, response: EInvoice }),
];

/**
 * Plan 12: VAT, corporate tax and e-invoicing. Owner and hr only; no
 * DELETE route (removal is a status).
 */
export const VAT_ROUTES: readonly RouteDef[] = [
  ...SETUP,
  ...LEDGER,
  ...DEC17,
  ...RETURNS,
  ...CT,
  ...READINESS,
  ...EINVOICES,
  ...MATCHING,
];
