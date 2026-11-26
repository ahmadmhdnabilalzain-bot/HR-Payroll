import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  closeCycle,
  getCalibration,
  setFinalRating,
  startCalibration,
} from "../talent/calibration";

/** Plan 10 Task 5: calibration (owner and hr) and close (owner). */
export function registerTalentCalibrationRoutes(app: App, deps: AppDeps) {
  register(app, deps, "startCalibration", startCalibration);
  register(app, deps, "getCalibration", getCalibration);
  register(app, deps, "setFinalRating", setFinalRating);
  register(app, deps, "closeAppraisalCycle", closeCycle);
}
