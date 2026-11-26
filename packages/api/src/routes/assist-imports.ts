import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createImport,
  getImport,
  listImports,
  putMapping,
} from "../import/batches";
import { downloadFindings, validateImport } from "../import/dry-run";

/** Plan 17 import routes (Tasks 1 to 3). */
export function registerImportRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "createImport", createImport);
  register(app, deps, "listImports", listImports);
  register(app, deps, "getImport", getImport);
  register(app, deps, "putImportMapping", putMapping);
  register(app, deps, "validateImport", validateImport);
  register(app, deps, "downloadImportFindings", downloadFindings);
}
