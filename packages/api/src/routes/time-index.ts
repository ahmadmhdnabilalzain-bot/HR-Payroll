import type { AppDeps } from "../deps";
import type { App } from "../http/context";
import { registerTimeSettingsRoutes } from "./time-settings";
import { registerTimeRosterRoutes } from "./time-rosters";
import { registerTimeSwapRoutes } from "./time-swaps";
import { registerTimeCorrectionRoutes } from "./time-corrections";
import { registerTimesheetRoutes } from "./time-timesheets";
import { registerTimeLeaveRoutes } from "./time-leave";
import { registerTimeCalendarRoutes } from "./time-calendar";
import { registerTimeStaffingRoutes } from "./time-staffing";
import { registerWfhRoutes } from "./wfh";
import { registerWfhDataRoutes } from "./wfh-data";
import { registerTimeDeviceRoutes } from "./time-devices";
import { registerTimeReaderRoutes } from "./time-reader";

/** Every Plan 9 route group (contract TIME_ROUTES). */
export function registerTimeRoutes(app: App, deps: AppDeps): void {
  registerTimeSettingsRoutes(app, deps);
  registerTimeRosterRoutes(app, deps);
  registerTimeSwapRoutes(app, deps);
  registerTimeCorrectionRoutes(app, deps);
  registerTimesheetRoutes(app, deps);
  registerTimeLeaveRoutes(app, deps);
  registerTimeCalendarRoutes(app, deps);
  registerTimeStaffingRoutes(app, deps);
  registerWfhRoutes(app, deps);
  registerWfhDataRoutes(app, deps);
  // The device punch routes (contract TIME_DEVICE_ROUTES).
  registerTimeDeviceRoutes(app, deps);
  // Live reader sync (contract TIME_READER_ROUTES).
  registerTimeReaderRoutes(app, deps);
}
