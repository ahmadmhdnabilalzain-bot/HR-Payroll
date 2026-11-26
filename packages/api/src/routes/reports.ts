import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createDefinition,
  downloadExport,
  exportNow,
  listDatasets,
  listDefinitions,
  listExports,
  updateDefinition,
} from "../reports/definitions";
import { runReport } from "../reports/run";
import {
  createSchedule,
  listSchedules,
  updateSchedule,
} from "../reports/schedules";

export function registerReportRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listReportDatasets", listDatasets);
  register(app, deps, "runReport", runReport);
  register(app, deps, "listReportDefinitions", listDefinitions);
  register(app, deps, "createReportDefinition", createDefinition);
  register(app, deps, "updateReportDefinition", updateDefinition);
  register(app, deps, "exportReport", exportNow);
  register(app, deps, "listReportExports", listExports);
  register(app, deps, "downloadReportExport", downloadExport);
  register(app, deps, "listReportSchedules", listSchedules);
  register(app, deps, "createReportSchedule", createSchedule);
  register(app, deps, "updateReportSchedule", updateSchedule);
}
