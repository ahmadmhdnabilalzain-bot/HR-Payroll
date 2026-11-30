import {
  PayGroupChain,
  PayGroupChainInput,
  PayGroupChainList,
  PayGroupParams,
} from "./payroll-chain-groups";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

/**
 * The sign-off chain per pay group. Owner and HR read; the owner, with
 * a recent MFA code, sets (as the company chain).
 */
export const PAY_GROUP_CHAIN_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "listPayGroupChains", method: "GET",
    path: "/v1/pay-group-chains", response: PayGroupChainList }),
  ten(PAYROLL, { id: "getPayGroupChain", method: "GET",
    path: "/v1/pay-group-chains/{group}", params: PayGroupParams,
    response: PayGroupChain }),
  ten(OWNER, { id: "putPayGroupChain", method: "PUT",
    path: "/v1/pay-group-chains/{group}", params: PayGroupParams,
    body: PayGroupChainInput, response: PayGroupChain,
    mfa: true, recentMfa: true }),
];
