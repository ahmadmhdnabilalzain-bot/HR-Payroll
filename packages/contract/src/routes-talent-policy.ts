import { Kudos, KudosCreate, KudosFeed, KudosHide, KudosQuery } from
  "./kudos";
import {
  AckDueList,
  LibraryVersionHistory,
  PolicyAckOverview,
  PolicyAckQuery,
} from "./policy-ack";
import { IdParams } from "./primitives";
import { ALL_ROLES, PAYROLL, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/** Plan 10 Task 8: policy acknowledgement tracking and kudos. */
export const TALENT_POLICY_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listLibraryVersions", method: "GET",
    path: "/v1/library/{id}/versions", ...one,
    response: LibraryVersionHistory }),
  ten(PAYROLL, { id: "getPolicyAckOverview", method: "GET",
    path: "/v1/policy-acknowledgements", query: PolicyAckQuery,
    response: PolicyAckOverview }),
  ten(ALL_ROLES, { id: "listMyAcknowledgementsDue", method: "GET",
    path: "/v1/me/acknowledgements-due", response: AckDueList }),
  ten(ALL_ROLES, { id: "listKudos", method: "GET", path: "/v1/kudos",
    query: KudosQuery, response: KudosFeed }),
  ten(ALL_ROLES, { id: "postKudos", method: "POST", path: "/v1/kudos",
    body: KudosCreate, response: Kudos, status: 201 }),
  ten(PAYROLL, { id: "hideKudos", method: "POST",
    path: "/v1/kudos/{id}/hide", ...one, body: KudosHide, response: Kudos }),
];
