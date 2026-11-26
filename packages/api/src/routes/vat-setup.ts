import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  createTaxCategory,
  listTaxCategories,
  updateTaxCategory,
} from "../tax/categories";
import { taxParameters } from "../tax/parameters";
import { getTaxProfile, putTaxProfile } from "../tax/profile";
import { dubaiDate } from "../time/dubai";

/** Plan 12 Task 6: parameters, tax profile and VAT categories. */
export function registerVatSetupRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getVatParameters", async (ctx) =>
    taxParameters(dubaiDate(ctx.deps.now())));
  register(app, deps, "getTaxProfile", (ctx) =>
    getTaxProfile(ctx.tx, ctx.tenant!.companyId));
  register(app, deps, "putTaxProfile", putTaxProfile);
  register(app, deps, "listTaxCategories", async (ctx) =>
    ({ items: await listTaxCategories(ctx.tx, ctx.tenant!.companyId) }));
  register(app, deps, "createTaxCategory", createTaxCategory);
  register(app, deps, "updateTaxCategory", updateTaxCategory);
}
