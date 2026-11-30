import {
  OtherPayChain,
  OtherPayChainInput,
  OtherPayDeclineInput,
  OtherPaymentCreate,
  OtherPaymentFileText,
  OtherPaymentList,
  OtherPayment,
  OtherPayPaymentInput,
  OtherPayStatementInput,
} from "./other-payments";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

/**
 * Other payments (LEDGER 24ba, spec 10a): NOT A PAYROLL. Owner and HR
 * only; the handler masks amounts for any other reader. The owner, with
 * a recent code, sets the chain; the last step of a chain needs a recent
 * code from whoever signs it (checked in the handler: the step is
 * dynamic). A payment is voided only while it is a draft.
 */
const one = { params: IdParams } as const;

export const OTHER_PAY_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getOtherPaymentChain", method: "GET",
    path: "/v1/other-payment-chain", response: OtherPayChain }),
  ten(OWNER, { id: "putOtherPaymentChain", method: "PUT",
    path: "/v1/other-payment-chain", body: OtherPayChainInput,
    response: OtherPayChain, mfa: true, recentMfa: true }),
  ten(PAYROLL, { id: "listOtherPayments", method: "GET",
    path: "/v1/other-payments", response: OtherPaymentList }),
  ten(PAYROLL, { id: "createOtherPayment", method: "POST",
    path: "/v1/other-payments", body: OtherPaymentCreate,
    response: OtherPayment, status: 201 }),
  ten(PAYROLL, { id: "getOtherPayment", method: "GET",
    path: "/v1/other-payments/{id}", ...one, response: OtherPayment }),
  ten(PAYROLL, { id: "signOffOtherPayment", method: "POST",
    path: "/v1/other-payments/{id}/sign-off", ...one,
    response: OtherPayment }),
  ten(PAYROLL, { id: "declineOtherPayment", method: "POST",
    path: "/v1/other-payments/{id}/decline", ...one,
    body: OtherPayDeclineInput, response: OtherPayment }),
  ten(PAYROLL, { id: "voidOtherPayment", method: "POST",
    path: "/v1/other-payments/{id}/void", ...one,
    response: OtherPayment }),
  ten(PAYROLL, { id: "recordOtherPayment", method: "POST",
    path: "/v1/other-payments/{id}/payment", ...one,
    body: OtherPayPaymentInput, response: OtherPayment }),
  ten(PAYROLL, { id: "attachOtherPaymentStatementLine", method: "POST",
    path: "/v1/other-payments/{id}/statement-line", ...one,
    body: OtherPayStatementInput, response: OtherPayment }),
  ten(PAYROLL, { id: "downloadOtherPaymentFile", method: "GET",
    path: "/v1/other-payments/{id}/file", ...one,
    response: OtherPaymentFileText, contentType: "text/plain",
    mfa: true, recentMfa: true }),
];
