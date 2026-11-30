import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { getBiFeed, listBiDatasets, type BiDeps } from "../bi/handlers";
import { headcountProvider } from "../bi/headcount";
import { getBiAllowList, setBiAllowList } from "../bi/allow";
import { dbPolicy } from "../bi/policy";

/** REP-020: the read-only BI feed (default deny: per-key allow-list). */
export function registerBiRoutes(app: App, deps: AppDeps,
  bi: BiDeps = { provider: headcountProvider, policy: dbPolicy() }): void {
  register(app, deps, "listBiDatasets", (c) => listBiDatasets(c, bi));
  register(app, deps, "getBiFeed", (c) => getBiFeed(c, bi));
  register(app, deps, "getBiAllowList", (c) => getBiAllowList(c));
  register(app, deps, "setBiAllowList", (c) => setBiAllowList(c, bi));
}
