import type { z } from "zod";
import * as categories from "./categories";
import * as ct from "./corporate-tax";
import * as d17 from "./employee-expense";
import * as readiness from "./einvoicing-readiness";
import * as einvoice from "./einvoice";
import * as match from "./einvoice-match";
import * as owner from "../owner/deadlines";
import * as ledger from "./ledger";
import * as parameters from "./parameters";
import * as profile from "./profile";
import * as returns from "./returns";

/** Plan 12's named schemas (OpenAPI components and EXAMPLES keys). */
const NAMES: [Record<string, unknown>, string[]][] = [
  [profile, ["TaxProfileBody", "TaxProfile", "TaxProfileUpdate"]],
  [categories, ["TaxCategory", "TaxCategoryList", "TaxCategoryCreate",
    "TaxCategoryUpdate"]],
  [parameters, ["ParamView", "TaxParameters"]],
  [ledger, ["VatDocumentInput", "VatDocumentUpdate", "DocumentFinding",
    "VatDocument", "VatDocumentList", "VatDocumentVoid",
    "ExpenseImportRequest", "ExpenseImportResult", "TrnCheckRequest",
    "TrnCheck"]],
  [d17, ["ConditionView", "CaseView", "EmployeeExpenseCatalogue",
    "EmployeeExpenseAssessmentPut", "EmployeeExpenseAssessmentView"]],
  [returns, ["FtaBoxPut", "VatReturnInputs", "BoxView", "VatPeriodView",
    "VatPeriodList", "VatReturn", "VatReturnCompute", "MarkFiled",
    "Vat201Export", "RegisterRow", "DocumentRegister", "VatChecklistItem",
    "UploadChecklist"]],
  [ct, ["CtAdjustment", "CtWorksheetInputs", "CtWorksheetCreate",
    "CtRule", "CtResult", "CtWorksheet", "CtWorksheetList",
    "CtWorksheetUpdate"]],
  [owner, ["Exposure"]],
  [readiness, ["ReadinessBody", "ReadinessPut", "EinvoicingReadiness"]],
  [einvoice, ["EInvoiceAddress", "EInvoiceParty", "EInvoiceLine",
    "EInvoiceDraft", "EInvoiceTotals", "EInvoiceCanonical", "EInvoice",
    "EInvoiceList", "SyncResult"]],
  [match, ["MatchSuggestion", "MatchSuggestions", "MatchRequest",
    "CreatePurchaseRequest"]],
];

export const TAX_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.flatMap(([mod, names]) => names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  })));
