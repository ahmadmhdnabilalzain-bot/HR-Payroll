import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  getAlertRules,
  getErrorGroup,
  getUptime,
  listErrorGroups,
  putAlertRules,
  limitReports,
  reportError,
} from "../monitor/service";

/** Error monitoring and uptime (24al, 24cy). */
export function registerMonitorRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "reportError", reportError, undefined,
    limitReports);
  register(app, deps, "listErrorGroups", listErrorGroups);
  register(app, deps, "getErrorGroup", getErrorGroup);
  register(app, deps, "getAlertRules", getAlertRules);
  register(app, deps, "putAlertRules", putAlertRules);
  register(app, deps, "getUptime", getUptime);
}
