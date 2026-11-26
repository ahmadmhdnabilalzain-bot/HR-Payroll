import type { AppDeps } from "../deps";
import type { App } from "../http/context";
import { registerTalentAppraisalRoutes } from "./talent-appraisals";
import { registerTalentBonusRoutes } from "./talent-bonus";
import { registerTalentCalibrationRoutes } from "./talent-calibration";
import { registerTalentOkrRoutes } from "./talent-okr";
import { registerTalentOrgRoutes } from "./talent-org";
import { registerTalentPolicyRoutes } from "./talent-policy";
import { registerTalentSettingsRoutes } from "./talent-settings";
import { registerTalentSurveyRoutes } from "./talent-surveys";
import { registerTalentTrainingRoutes } from "./talent-training";

/** Plan 10's routes (the contract's TALENT_ROUTES). */
export function registerTalentRoutes(app: App, deps: AppDeps): void {
  registerTalentSettingsRoutes(app, deps);
  registerTalentOrgRoutes(app, deps);
  registerTalentOkrRoutes(app, deps);
  registerTalentAppraisalRoutes(app, deps);
  registerTalentCalibrationRoutes(app, deps);
  registerTalentBonusRoutes(app, deps);
  registerTalentTrainingRoutes(app, deps);
  registerTalentPolicyRoutes(app, deps);
  registerTalentSurveyRoutes(app, deps);
}
