import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  addKpiReading,
  createKpi,
  getKpi,
  listKpis,
  updateKpi,
} from "../talent/kpis";
import {
  createObjective,
  getObjective,
  listObjectives,
  updateObjective,
} from "../talent/objectives";

/** Plan 10 Task 3: objectives and KPIs. */
export function registerTalentOkrRoutes(app: App, deps: AppDeps) {
  register(app, deps, "listObjectives", listObjectives);
  register(app, deps, "createObjective", createObjective);
  register(app, deps, "getObjective", getObjective);
  register(app, deps, "updateObjective", updateObjective);
  register(app, deps, "listKpis", listKpis);
  register(app, deps, "createKpi", createKpi);
  register(app, deps, "getKpi", getKpi);
  register(app, deps, "updateKpi", updateKpi);
  register(app, deps, "addKpiReading", addKpiReading);
}
