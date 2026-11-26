import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { getSummary, requestSummary } from "../meetings/summary";

export function registerMeetingSummaryRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "requestSummary", (ctx) =>
    requestSummary(ctx, ctx.params.id));
  register(app, deps, "getSummary", (ctx) => getSummary(ctx, ctx.params.id));
}
