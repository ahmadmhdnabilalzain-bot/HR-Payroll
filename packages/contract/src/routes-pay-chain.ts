import { PayRunChain, PayRunChainInput } from "./payroll-chain";
import { PayRun } from "./payroll";
import { PAY_GROUP_CHAIN_ROUTES } from "./routes-pay-chain-groups";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

/**
 * The pay run's sign-off chain (LEDGER 24bg). Owner and HR read it;
 * the owner, with a recent MFA code, sets it. Owner and HR reach the
 * sign-off route (they already see the run's pay): the handler then
 * checks the next step (the role, or for a finance step the finance
 * `approve` grant held now) and that the person has signed no earlier
 * step.
 */
export const PAY_CHAIN_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getPayRunChain", method: "GET",
    path: "/v1/pay-run-chain", response: PayRunChain }),
  ten(OWNER, { id: "putPayRunChain", method: "PUT",
    path: "/v1/pay-run-chain", body: PayRunChainInput,
    response: PayRunChain, mfa: true, recentMfa: true }),
  ten(PAYROLL, { id: "signOffPayRun", method: "POST",
    path: "/v1/pay-runs/{id}/sign-off", params: IdParams,
    response: PayRun }),
  ...PAY_GROUP_CHAIN_ROUTES,
];
