import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  downloadSalaryFile,
  downloadSifFile,
  generateSalaryFile,
  generateSifFile,
  getSalaryFile,
  getSifFile,
} from "../payroll/sif-files";

/**
 * The WPS file routes answer for a tenant whose route is `required`;
 * the neutral salary file routes answer for every other route. Each
 * handler checks its own side (404 otherwise).
 */
export function registerSifRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "generateSif", generateSifFile);
  register(app, deps, "getSifFile", getSifFile);
  register(app, deps, "downloadSifFile", downloadSifFile);
  register(app, deps, "generateSalaryFile", generateSalaryFile);
  register(app, deps, "getSalaryFile", getSalaryFile);
  register(app, deps, "downloadSalaryFile", downloadSalaryFile);
}
