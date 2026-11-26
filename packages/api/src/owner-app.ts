import type { AppDeps } from "./deps";
import type { App } from "./http/context";
import { registerGateRoutes } from "./routes/gate";
import { registerDeadlineRoutes } from "./routes/deadlines";
import { registerReplayRoutes } from "./routes/replay";

/** Plan 11 routes: gate, replay, deadlines, reports and evidence. */
export function registerOwnerApp(app: App, deps: AppDeps): void {
  registerGateRoutes(app, deps);
  registerReplayRoutes(app, deps);
  registerDeadlineRoutes(app, deps);
}
