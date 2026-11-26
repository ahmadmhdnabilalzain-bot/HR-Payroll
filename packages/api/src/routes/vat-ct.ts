import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createCt,
  finaliseCt,
  getCt,
  listCt,
  updateCt,
} from "../tax/corporate-tax";

/** Plan 12 Task 10: corporate tax worksheets. */
export function registerVatCtRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listCtWorksheets", listCt);
  register(app, deps, "createCtWorksheet", createCt);
  register(app, deps, "getCtWorksheet", getCt);
  register(app, deps, "updateCtWorksheet", updateCt);
  register(app, deps, "finaliseCtWorksheet", finaliseCt);
}
