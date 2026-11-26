import {
  BonusEdit,
  BonusGenerateResult,
  BonusIncluded,
  BonusPayInputList,
  BonusPlan,
  BonusPlanPut,
  BonusProposal,
  BonusProposalList,
  BonusQuery,
  BonusReject,
  PayInputQuery,
} from "./bonus";
import { IdParams } from "./primitives";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/** Plan 10 Task 6: bonus proposals (owner and hr only; proposals). */
export const TALENT_BONUS_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getBonusPlan", method: "GET",
    path: "/v1/appraisal-cycles/{id}/bonus-plan", ...one,
    response: BonusPlan }),
  ten(OWNER, { id: "putBonusPlan", method: "PUT",
    path: "/v1/appraisal-cycles/{id}/bonus-plan", ...one,
    body: BonusPlanPut, response: BonusPlan }),
  ten(PAYROLL, { id: "generateBonusProposals", method: "POST",
    path: "/v1/appraisal-cycles/{id}/bonus-proposals", ...one,
    response: BonusGenerateResult }),
  ten(PAYROLL, { id: "listBonusProposals", method: "GET",
    path: "/v1/bonus-proposals", query: BonusQuery,
    response: BonusProposalList }),
  ten(PAYROLL, { id: "updateBonusProposal", method: "PATCH",
    path: "/v1/bonus-proposals/{id}", ...one, body: BonusEdit,
    response: BonusProposal }),
  ten(OWNER, { id: "approveBonusProposal", method: "POST",
    path: "/v1/bonus-proposals/{id}/approve", ...one, mfa: true,
    response: BonusProposal }),
  ten(PAYROLL, { id: "rejectBonusProposal", method: "POST",
    path: "/v1/bonus-proposals/{id}/reject", ...one, body: BonusReject,
    response: BonusProposal }),
  ten(PAYROLL, { id: "listBonusPayInputs", method: "GET",
    path: "/v1/bonus-pay-inputs", query: PayInputQuery,
    response: BonusPayInputList }),
  ten(PAYROLL, { id: "markBonusIncluded", method: "POST",
    path: "/v1/bonus-proposals/{id}/mark-included", ...one,
    body: BonusIncluded, response: BonusProposal }),
];
