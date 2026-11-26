import { IdParams } from "./primitives";
import { ALL_ROLES, OWNER, PAYROLL, ten, type RouteDef } from "./route-def";
import {
  RatingScale,
  RatingScaleCreate,
  RatingScaleList,
  RatingScaleUpdate,
  TalentSettings,
  TalentSettingsUpdate,
} from "./talent-settings";

const one = { params: IdParams };

/** Plan 10 Task 1: talent settings and rating scales. */
export const TALENT_SETTINGS_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getTalentSettings", method: "GET",
    path: "/v1/talent-settings", response: TalentSettings }),
  ten(OWNER, { id: "putTalentSettings", method: "PUT",
    path: "/v1/talent-settings", body: TalentSettingsUpdate,
    response: TalentSettings }),
  ten(ALL_ROLES, { id: "listRatingScales", method: "GET",
    path: "/v1/rating-scales", response: RatingScaleList }),
  ten(PAYROLL, { id: "createRatingScale", method: "POST",
    path: "/v1/rating-scales", body: RatingScaleCreate,
    response: RatingScale, status: 201 }),
  ten(PAYROLL, { id: "updateRatingScale", method: "PATCH",
    path: "/v1/rating-scales/{id}", ...one, body: RatingScaleUpdate,
    response: RatingScale }),
];
