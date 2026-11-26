import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { co } from "../talent/ctx";
import { createScale, listScales, updateScale } from "../talent/scales";
import { getTalentSettings, putTalentSettings } from "../talent/settings";

/** Plan 10 Task 1: talent settings and rating scales. */
export function registerTalentSettingsRoutes(app: App, deps: AppDeps) {
  register(app, deps, "getTalentSettings",
    (ctx: ReqCtx) => getTalentSettings(ctx.tx, co(ctx)));
  register(app, deps, "putTalentSettings", putTalentSettings);
  register(app, deps, "listRatingScales", listScales);
  register(app, deps, "createRatingScale", createScale);
  register(app, deps, "updateRatingScale", updateScale);
}
