import type { RouteDef } from "./route-def";
import { TALENT_SETTINGS_ROUTES } from "./routes-talent-settings";

/** Plan 10's routes (performance, learning, talent), in task order. */
export const TALENT_ROUTES: readonly RouteDef[] = [
  ...TALENT_SETTINGS_ROUTES,
];
