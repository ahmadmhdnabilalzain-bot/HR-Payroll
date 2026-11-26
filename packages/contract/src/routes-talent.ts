import type { RouteDef } from "./route-def";
import { TALENT_APPRAISAL_ROUTES } from "./routes-talent-appraisals";
import { TALENT_BONUS_ROUTES } from "./routes-talent-bonus";
import { TALENT_CALIBRATION_ROUTES } from "./routes-talent-calibration";
import { TALENT_OKR_ROUTES } from "./routes-talent-okr";
import { TALENT_POLICY_ROUTES } from "./routes-talent-policy";
import { TALENT_ORG_ROUTES } from "./routes-talent-org";
import { TALENT_SETTINGS_ROUTES } from "./routes-talent-settings";
import { TALENT_SURVEY_ROUTES } from "./routes-talent-surveys";
import { TALENT_TRAINING_ROUTES } from "./routes-talent-training";

/** Plan 10's routes (performance, learning, talent), in task order. */
export const TALENT_ROUTES: readonly RouteDef[] = [
  ...TALENT_SETTINGS_ROUTES,
  ...TALENT_ORG_ROUTES,
  ...TALENT_OKR_ROUTES,
  ...TALENT_APPRAISAL_ROUTES,
  ...TALENT_CALIBRATION_ROUTES,
  ...TALENT_BONUS_ROUTES,
  ...TALENT_TRAINING_ROUTES,
  ...TALENT_POLICY_ROUTES,
  ...TALENT_SURVEY_ROUTES,
];
