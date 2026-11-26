import {
  Kpi,
  KpiCreate,
  KpiList,
  KpiQuery,
  KpiReadingCreate,
  KpiUpdate,
  Objective,
  ObjectiveCreate,
  ObjectiveList,
  ObjectiveQuery,
  ObjectiveUpdate,
} from "./okr";
import { IdParams } from "./primitives";
import { ALL_ROLES, ten, type RouteDef } from "./route-def";

const one = { params: IdParams };

/** Plan 10 Task 3: objectives and KPIs (all roles, scoped). */
export const TALENT_OKR_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listObjectives", method: "GET",
    path: "/v1/objectives", query: ObjectiveQuery,
    response: ObjectiveList }),
  ten(ALL_ROLES, { id: "createObjective", method: "POST",
    path: "/v1/objectives", body: ObjectiveCreate, response: Objective,
    status: 201 }),
  ten(ALL_ROLES, { id: "getObjective", method: "GET",
    path: "/v1/objectives/{id}", ...one, response: Objective }),
  ten(ALL_ROLES, { id: "updateObjective", method: "PATCH",
    path: "/v1/objectives/{id}", ...one, body: ObjectiveUpdate,
    response: Objective }),
  ten(ALL_ROLES, { id: "listKpis", method: "GET", path: "/v1/kpis",
    query: KpiQuery, response: KpiList }),
  ten(ALL_ROLES, { id: "createKpi", method: "POST", path: "/v1/kpis",
    body: KpiCreate, response: Kpi, status: 201 }),
  ten(ALL_ROLES, { id: "getKpi", method: "GET", path: "/v1/kpis/{id}",
    ...one, response: Kpi }),
  ten(ALL_ROLES, { id: "updateKpi", method: "PATCH",
    path: "/v1/kpis/{id}", ...one, body: KpiUpdate, response: Kpi }),
  ten(ALL_ROLES, { id: "addKpiReading", method: "POST",
    path: "/v1/kpis/{id}/readings", ...one, body: KpiReadingCreate,
    response: Kpi, status: 201 }),
];
