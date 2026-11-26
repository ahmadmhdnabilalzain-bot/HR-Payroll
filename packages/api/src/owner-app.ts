import type { AppDeps } from "./deps";
import type { App } from "./http/context";
import { registerGateRoutes } from "./routes/gate";
import { registerDeadlineRoutes } from "./routes/deadlines";
import { registerEvidenceRoutes } from "./routes/evidence";
import { registerReplayRoutes } from "./routes/replay";
import { registerReportRoutes } from "./routes/reports";
import { registerVerifyRoutes } from "./routes/verify";

/** Plan 11 routes: gate, replay, deadlines, reports and evidence. */
export function registerOwnerApp(app: App, deps: AppDeps): void {
  registerGateRoutes(app, deps);
  registerReplayRoutes(app, deps);
  registerDeadlineRoutes(app, deps);
  registerVerifyRoutes(app, deps);
  registerReportRoutes(app, deps);
  registerEvidenceRoutes(app, deps);
}
