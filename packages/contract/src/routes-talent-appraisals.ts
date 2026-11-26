import {
  Appraisal,
  AppraisalCycle,
  AppraisalCycleCreate,
  AppraisalCycleList,
  AppraisalCycleUpdate,
  AppraisalQuery,
  AppraisalSummaryList,
  PeerNomination,
  PeerTaskList,
  ReviewParams,
  ReviewSave,
} from "./appraisals";
import { IdParams } from "./primitives";
import {
  ALL_ROLES,
  DECIDERS,
  PAYROLL,
  ten,
  type RouteDef,
} from "./route-def";

const one = { params: IdParams };

/** Plan 10 Task 4: appraisal cycles and reviews. */
export const TALENT_APPRAISAL_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listAppraisalCycles", method: "GET",
    path: "/v1/appraisal-cycles", response: AppraisalCycleList }),
  ten(PAYROLL, { id: "createAppraisalCycle", method: "POST",
    path: "/v1/appraisal-cycles", body: AppraisalCycleCreate,
    response: AppraisalCycle, status: 201 }),
  ten(ALL_ROLES, { id: "getAppraisalCycle", method: "GET",
    path: "/v1/appraisal-cycles/{id}", ...one, response: AppraisalCycle }),
  ten(PAYROLL, { id: "updateAppraisalCycle", method: "PATCH",
    path: "/v1/appraisal-cycles/{id}", ...one, body: AppraisalCycleUpdate,
    response: AppraisalCycle }),
  ten(PAYROLL, { id: "openAppraisalCycle", method: "POST",
    path: "/v1/appraisal-cycles/{id}/open", ...one,
    response: AppraisalCycle }),
  ten(ALL_ROLES, { id: "listAppraisals", method: "GET",
    path: "/v1/appraisals", query: AppraisalQuery,
    response: AppraisalSummaryList }),
  ten(ALL_ROLES, { id: "getAppraisal", method: "GET",
    path: "/v1/appraisals/{id}", ...one, response: Appraisal }),
  ten(DECIDERS, { id: "nominatePeers", method: "PUT",
    path: "/v1/appraisals/{id}/peers", ...one, body: PeerNomination,
    response: Appraisal }),
  ten(ALL_ROLES, { id: "saveReview", method: "PUT",
    path: "/v1/appraisals/{id}/reviews/{kind}", params: ReviewParams,
    body: ReviewSave, response: Appraisal }),
  ten(ALL_ROLES, { id: "listMyPeerReviews", method: "GET",
    path: "/v1/me/peer-reviews", response: PeerTaskList }),
];
