import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createImport,
  getImport,
  listImports,
  putMapping,
} from "../import/batches";
import { downloadFindings, validateImport } from "../import/dry-run";
import { commitImport, discardImport } from "../import/apply";
import { importReport, rollbackImport } from "../import/rollback";

/** Plan 17 import routes (Tasks 1 to 3). */
export function registerImportRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "createImport", createImport);
  register(app, deps, "listImports", listImports);
  register(app, deps, "getImport", getImport);
  register(app, deps, "putImportMapping", putMapping);
  register(app, deps, "validateImport", validateImport);
  register(app, deps, "downloadImportFindings", downloadFindings);
  register(app, deps, "commitImport", commitImport);
  register(app, deps, "rollbackImport", rollbackImport);
  register(app, deps, "discardImport", discardImport);
  register(app, deps, "getImportReport", importReport);
}
