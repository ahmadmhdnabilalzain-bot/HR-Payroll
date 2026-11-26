import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { respondSurvey, surveyResults } from "../talent/survey-answers";
import {
  closeSurvey,
  createSurvey,
  getSurvey,
  listSurveys,
  openSurvey,
  updateSurvey,
} from "../talent/surveys";

/** Plan 10 Task 9: pulse surveys and eNPS. */
export function registerTalentSurveyRoutes(app: App, deps: AppDeps) {
  register(app, deps, "listSurveys", listSurveys);
  register(app, deps, "createSurvey", createSurvey);
  register(app, deps, "getSurvey", getSurvey);
  register(app, deps, "updateSurvey", updateSurvey);
  register(app, deps, "openSurvey", openSurvey);
  register(app, deps, "closeSurvey", closeSurvey);
  register(app, deps, "respondSurvey", respondSurvey);
  register(app, deps, "getSurveyResults", surveyResults);
}
