import {
  PayDeduction,
  PayDeductionCreate,
  PayDeductionList,
  PayDeductionQuery,
  PayTerms,
  PayTermsUpdate,
} from "./payroll-records";
import { PayrollPolicy, PayrollPolicyInput } from "./payroll-policy";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/**
 * The records a pay run computes from (LEDGER 24av). Owner and HR
 * only: a manager or employee is refused, and every write is audited.
 */
export const PAY_RECORD_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getPayrollPolicy", method: "GET",
    path: "/v1/payroll-policy", response: PayrollPolicy }),
  ten(OWNER, { id: "putPayrollPolicy", method: "PUT",
    path: "/v1/payroll-policy", body: PayrollPolicyInput,
    response: PayrollPolicy, mfa: true, recentMfa: true }),
  ten(PAYROLL, { id: "getPayTerms", method: "GET",
    path: "/v1/employees/{id}/pay-terms", ...one, response: PayTerms }),
  ten(PAYROLL, { id: "putPayTerms", method: "PUT",
    path: "/v1/employees/{id}/pay-terms", ...one, body: PayTermsUpdate,
    response: PayTerms }),
  ten(PAYROLL, { id: "listPayDeductions", method: "GET",
    path: "/v1/pay-deductions", query: PayDeductionQuery,
    response: PayDeductionList }),
  ten(PAYROLL, { id: "createPayDeduction", method: "POST",
    path: "/v1/pay-deductions", body: PayDeductionCreate,
    response: PayDeduction, status: 201 }),
  ten(PAYROLL, { id: "cancelPayDeduction", method: "POST",
    path: "/v1/pay-deductions/{id}/cancel", ...one,
    response: PayDeduction }),
];
