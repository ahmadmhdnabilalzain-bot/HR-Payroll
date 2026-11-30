import { BiAllowList, BiAllowSet, BiDatasetList, BiFeed, BiFeedParams,
  BiFeedQuery } from "./bi-feed";
import { IdParams } from "./primitives";
import { OWNER, ten, type RouteDef } from "./route-def";

const csv = "text/csv-optional" as const;

/**
 * REP-020 BI feed (read only). HR and the owner (General manager)
 * open the feed from a session; a client reads it with its own API
 * key (scope `bi:read`), which runs as the key's service seat.
 */
export const BI_ROUTES: readonly RouteDef[] = [
  ten([...OWNER, "hr"], { id: "listBiDatasets", method: "GET",
    path: "/v1/bi/datasets", response: BiDatasetList }),
  ten([...OWNER, "hr"], { id: "getBiFeed", method: "GET",
    path: "/v1/bi/feed/{dataset}", params: BiFeedParams,
    query: BiFeedQuery, response: BiFeed, contentType: csv }),
  ten(OWNER, { id: "getBiAllowList", method: "GET",
    path: "/v1/bi/allow-list/{id}", params: IdParams,
    response: BiAllowList }),
  ten(OWNER, { id: "setBiAllowList", method: "PUT",
    path: "/v1/bi/allow-list/{id}", params: IdParams, body: BiAllowSet,
    response: BiAllowList, mfa: true, recentMfa: true }),
];
