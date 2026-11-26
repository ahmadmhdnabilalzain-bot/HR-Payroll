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
import { TaxParameters } from "./tax/parameters";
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

/**
 * Plan 12: VAT, corporate tax and e-invoicing. Owner and hr only; no
 * DELETE route (removal is a status).
 */
export const VAT_ROUTES: readonly RouteDef[] = [
  ...SETUP,
  ...LEDGER,
  ...DEC17,
];
