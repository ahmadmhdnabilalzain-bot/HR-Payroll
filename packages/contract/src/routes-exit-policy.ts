import {
  ExitNoticeOverrideUpdate,
  ExitPolicyUpdate,
  ExitPolicyView,
  ExitSignatureInput,
  ExitSignatureView,
} from "./exit-policy";
import { IdParams } from "./primitives";
import { ALL_ROLES, PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/**
 * Exit settings (24ck, 24cl) and the settlement signature (24cd item 7).
 * Owner and hr read and change the settings; the signature routes are
 * scoped like the exit itself (the leaver may sign their own).
 */
export const EXIT_POLICY_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getExitPolicy", method: "GET",
    path: "/v1/exit-policy", response: ExitPolicyView }),
  ten(PAYROLL, { id: "putExitPolicy", method: "PUT",
    path: "/v1/exit-policy", body: ExitPolicyUpdate,
    response: ExitPolicyView }),
  ten(PAYROLL, { id: "putExitNoticeOverride", method: "PUT",
    path: "/v1/exit-policy/notice/{id}", ...one,
    body: ExitNoticeOverrideUpdate, response: ExitPolicyView }),
  ten(ALL_ROLES, { id: "getExitSettlementSignature", method: "GET",
    path: "/v1/exits/{id}/settlement-signature", ...one,
    response: ExitSignatureView }),
  ten(ALL_ROLES, { id: "recordExitSettlementSignature", method: "POST",
    path: "/v1/exits/{id}/settlement-signature", ...one,
    body: ExitSignatureInput, response: ExitSignatureView }),
  ten(PAYROLL, { id: "undoExitSettlementSignature", method: "POST",
    path: "/v1/exits/{id}/settlement-signature/undo", ...one,
    response: ExitSignatureView }),
];
