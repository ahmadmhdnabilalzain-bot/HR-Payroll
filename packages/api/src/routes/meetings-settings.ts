import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getMeetingCompliance,
  getMeetingSettings,
  putMeetingSettings,
} from "../meetings/settings";

export function registerMeetingSettingsRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "getMeetingSettings", (ctx) =>
    getMeetingSettings(ctx.tx, ctx.deps, ctx.tenant!.companyId));
  register(app, deps, "putMeetingSettings", putMeetingSettings);
  register(app, deps, "getMeetingCompliance", async (ctx) =>
    getMeetingCompliance(ctx.deps));
}
