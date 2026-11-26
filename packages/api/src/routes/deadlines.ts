import { complianceScore } from "../compliance/service";
import { listFilings, putFiling } from "../deadlines/filings";
import {
  downloadDeadlinesIcs,
  listDeadlines,
} from "../deadlines/service";
import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";

export function registerDeadlineRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listDeadlines", listDeadlines);
  register(app, deps, "downloadDeadlinesIcs", downloadDeadlinesIcs);
  register(app, deps, "listFilings", listFilings);
  register(app, deps, "putFiling", putFiling);
  register(app, deps, "getComplianceScore", complianceScore);
}
