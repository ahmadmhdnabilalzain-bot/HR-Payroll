import type { AppDeps } from "../deps";
import type { App } from "../http/context";
import { registerTalentOkrRoutes } from "./talent-okr";
import { registerTalentOrgRoutes } from "./talent-org";
import { registerTalentSettingsRoutes } from "./talent-settings";

/** Plan 10's routes (the contract's TALENT_ROUTES). */
export function registerTalentRoutes(app: App, deps: AppDeps): void {
  registerTalentSettingsRoutes(app, deps);
  registerTalentOrgRoutes(app, deps);
  registerTalentOkrRoutes(app, deps);
}
