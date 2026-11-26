import { IdParams } from "./primitives";
import { ALL_ROLES, PAYROLL, ten, type RouteDef } from "./route-def";
import {
  Survey,
  SurveyCreate,
  SurveyList,
  SurveyReceipt,
  SurveyResponseCreate,
  SurveyResults,
  SurveyUpdate,
} from "./surveys";

const one = { params: IdParams };

/** Plan 10 Task 9: pulse surveys and eNPS. */
export const TALENT_SURVEY_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "listSurveys", method: "GET", path: "/v1/surveys",
    response: SurveyList }),
  ten(PAYROLL, { id: "createSurvey", method: "POST", path: "/v1/surveys",
    body: SurveyCreate, response: Survey, status: 201 }),
  ten(ALL_ROLES, { id: "getSurvey", method: "GET",
    path: "/v1/surveys/{id}", ...one, response: Survey }),
  ten(PAYROLL, { id: "updateSurvey", method: "PATCH",
    path: "/v1/surveys/{id}", ...one, body: SurveyUpdate,
    response: Survey }),
  ten(PAYROLL, { id: "openSurvey", method: "POST",
    path: "/v1/surveys/{id}/open", ...one, response: Survey }),
  ten(PAYROLL, { id: "closeSurvey", method: "POST",
    path: "/v1/surveys/{id}/close", ...one, response: Survey }),
  ten(ALL_ROLES, { id: "respondSurvey", method: "POST",
    path: "/v1/surveys/{id}/responses", ...one,
    body: SurveyResponseCreate, response: SurveyReceipt, status: 201 }),
  ten(PAYROLL, { id: "getSurveyResults", method: "GET",
    path: "/v1/surveys/{id}/results", ...one, response: SurveyResults }),
];
