import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getAppraisal,
  listAppraisals,
  myPeerReviews,
} from "../talent/appraisals";
import {
  createCycle,
  getCycle,
  listCycles,
  openCycle,
  updateCycle,
} from "../talent/cycles";
import { nominatePeers, saveReview } from "../talent/reviews";

/** Plan 10 Task 4: appraisal cycles and reviews. */
export function registerTalentAppraisalRoutes(app: App, deps: AppDeps) {
  register(app, deps, "listAppraisalCycles", listCycles);
  register(app, deps, "createAppraisalCycle", createCycle);
  register(app, deps, "getAppraisalCycle", getCycle);
  register(app, deps, "updateAppraisalCycle", updateCycle);
  register(app, deps, "openAppraisalCycle", openCycle);
  register(app, deps, "listAppraisals", listAppraisals);
  register(app, deps, "getAppraisal", getAppraisal);
  register(app, deps, "nominatePeers", nominatePeers);
  register(app, deps, "saveReview", saveReview);
  register(app, deps, "listMyPeerReviews", myPeerReviews);
}
