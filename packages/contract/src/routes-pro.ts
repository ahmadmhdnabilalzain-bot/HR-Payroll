import {
  ProCaseCreate,
  ProCaseCreated,
  ProCaseDetail,
  ProCaseList,
  ProCaseParams,
  ProCaseView,
  ProInvoiceSubmit,
  ProLinkCreate,
  ProLinkIssued,
  ProLinkParams,
  ProLinkView,
  ProPaymentRecord,
  ProPortalCase,
  ProPortalReceipt,
  ProQuotationSubmit,
  ProTokenParams,
} from "./pro";
import { PAYROLL, pub, ten, type RouteDef } from "./route-def";

/**
 * The PRO share portal (24ae item 7, 24df). HR (owner and hr) raise
 * a case, issue and revoke links, record the payment and close. The
 * three portal routes are public: no session, the token in the path is
 * the credential (stored only as a hash, rate limited, every open
 * audited). They answer with the case's own fields only.
 */
export const PRO_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "createProCase", method: "POST",
    path: "/v1/pro/cases", body: ProCaseCreate, response: ProCaseCreated,
    status: 201 }),
  ten(PAYROLL, { id: "listProCases", method: "GET",
    path: "/v1/pro/cases", response: ProCaseList }),
  ten(PAYROLL, { id: "getProCase", method: "GET",
    path: "/v1/pro/cases/{id}", params: ProCaseParams,
    response: ProCaseDetail }),
  ten(PAYROLL, { id: "createProLink", method: "POST",
    path: "/v1/pro/cases/{id}/links", params: ProCaseParams,
    body: ProLinkCreate, response: ProLinkIssued, status: 201 }),
  ten(PAYROLL, { id: "revokeProLink", method: "POST",
    path: "/v1/pro/links/{id}/revoke", params: ProLinkParams,
    response: ProLinkView }),
  ten(PAYROLL, { id: "recordProPayment", method: "POST",
    path: "/v1/pro/cases/{id}/payment", params: ProCaseParams,
    body: ProPaymentRecord, response: ProCaseView }),
  ten(PAYROLL, { id: "closeProCase", method: "POST",
    path: "/v1/pro/cases/{id}/close", params: ProCaseParams,
    response: ProCaseView }),
  pub({ id: "getProPortal", method: "GET",
    path: "/v1/pro/portal/{token}", params: ProTokenParams,
    response: ProPortalCase }),
  pub({ id: "submitProQuotation", method: "POST",
    path: "/v1/pro/portal/{token}/quotation", params: ProTokenParams,
    body: ProQuotationSubmit, response: ProPortalReceipt, status: 201 }),
  pub({ id: "submitProInvoice", method: "POST",
    path: "/v1/pro/portal/{token}/invoice", params: ProTokenParams,
    body: ProInvoiceSubmit, response: ProPortalReceipt, status: 201 }),
];
