import {
  PayLeaverSettings,
  PayLeaverSettingsInput,
  PayLoanBalanceList,
  PayLoanBalanceQuery,
  PayRunLeaverSettlements,
} from "./pay-leaver";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

/** Leaver and deduction depth. Owner and HR only; writes are audited. */
export const PAY_LEAVER_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getPayLeaverSettings", method: "GET",
    path: "/v1/pay-leaver-settings", response: PayLeaverSettings }),
  ten(OWNER, { id: "putPayLeaverSettings", method: "PUT",
    path: "/v1/pay-leaver-settings", body: PayLeaverSettingsInput,
    response: PayLeaverSettings, mfa: true }),
  ten(PAYROLL, { id: "listPayLoanBalances", method: "GET",
    path: "/v1/pay-loan-balances", query: PayLoanBalanceQuery,
    response: PayLoanBalanceList }),
  ten(PAYROLL, { id: "getPayRunLeaverSettlements", method: "GET",
    path: "/v1/pay-runs/{id}/leaver-settlements", params: IdParams,
    response: PayRunLeaverSettlements }),
];
