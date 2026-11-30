import {
  PayCorrection,
  PayCorrectionCreate,
  PayCorrectionList,
  PayCorrectionQuery,
} from "./payroll-pay-corrections";
import { IdParams } from "./primitives";
import { PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/**
 * Pay corrections after sign-off (spec 7a). Owner and HR only. The
 * sign-off route walks the run's own chain: the handler checks the next
 * seat, that the person signed no earlier seat, and a recent MFA code on
 * the last. Void is for a draft only.
 */
export const PAY_CORRECTION_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "createPayCorrection", method: "POST",
    path: "/v1/pay-runs/{id}/pay-corrections", ...one,
    body: PayCorrectionCreate, response: PayCorrection, status: 201 }),
  ten(PAYROLL, { id: "listPayCorrections", method: "GET",
    path: "/v1/pay-runs/{id}/pay-corrections", ...one,
    query: PayCorrectionQuery, response: PayCorrectionList }),
  ten(PAYROLL, { id: "getPayCorrection", method: "GET",
    path: "/v1/pay-corrections/{id}", ...one, response: PayCorrection }),
  ten(PAYROLL, { id: "signOffPayCorrection", method: "POST",
    path: "/v1/pay-corrections/{id}/sign-off", ...one,
    response: PayCorrection }),
  ten(PAYROLL, { id: "declinePayCorrection", method: "POST",
    path: "/v1/pay-corrections/{id}/decline", ...one,
    response: PayCorrection }),
  ten(PAYROLL, { id: "voidPayCorrection", method: "POST",
    path: "/v1/pay-corrections/{id}/void", ...one,
    response: PayCorrection }),
];
