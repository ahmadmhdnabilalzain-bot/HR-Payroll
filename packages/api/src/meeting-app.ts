import type { AppDeps } from "./deps";
import type { App } from "./http/context";
import { registerMeetingSettingsRoutes } from "./routes/meetings-settings";

/** Plan 14 routes: in-app meetings (each task adds its file). */
export function registerMeetingApp(app: App, deps: AppDeps): void {
  registerMeetingSettingsRoutes(app, deps);
}
