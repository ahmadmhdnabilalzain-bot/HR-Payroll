import type {
  Company,
  CompanyUpdate,
  WpsRouteUpdate,
} from "@payroll/contract";
import { wpsComputed, type WpsRoute } from "@payroll/engine";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { setWpsRoute } from "../tenant/set-route";
import { wpsRouteState, type RouteState } from "../tenant/wps-route";

interface CompanyRow {
  id: string;
  name: string;
  name_ar: string | null;
  wps_employer_id: string | null;
  wps_bank_routing: string | null;
}

/**
 * The employer id and routing code exist on the routes whose file is
 * computed (`required`, `unconfirmed`). `excluded` returns `null`,
 * whatever the columns hold: the settings are not shown, and that route
 * never reads them.
 */
function toCompany(r: CompanyRow, st: RouteState): Company {
  const route: WpsRoute = st.route;
  return { id: r.id, name: r.name, nameAr: r.name_ar, wpsRoute: route,
    wpsRouteState: st.chosen ? "set" : "unset",
    wps: !wpsComputed(route) ? null
      : { employerId: r.wps_employer_id,
        bankRoutingCode: r.wps_bank_routing } };
}

/**
 * The route state, and a log line when no route was ever chosen: the
 * company is then read as `required` (the safe default) and the answer
 * says `unset`, so a missing choice is visible and not silent.
 */
async function routeStateOf(ctx: ReqCtx, companyId: string):
  Promise<RouteState> {
  const st = await wpsRouteState(ctx.tx, companyId);
  if (!st.chosen) {
    ctx.deps.log({ requestId: ctx.requestId, event: "tenant.wps-route.unset",
      companyId, appliedDefault: st.route });
  }
  return st;
}

export async function loadCompany(tx: Db, id: string): Promise<CompanyRow> {
  const [row] = await tx.query<CompanyRow>(
    `SELECT id, name, name_ar, wps_employer_id, wps_bank_routing
     FROM companies WHERE id = $1`, [id]);
  if (row === undefined) throw new ApiError("NOT_FOUND");
  return row;
}

function merged(r: CompanyRow, b: CompanyUpdate): CompanyRow {
  return {
    ...r,
    name: b.name ?? r.name,
    name_ar: b.nameAr === undefined ? r.name_ar : b.nameAr,
    wps_employer_id: b.wps === undefined ? r.wps_employer_id
      : b.wps.employerId,
    wps_bank_routing: b.wps === undefined ? r.wps_bank_routing
      : b.wps.bankRoutingCode,
  };
}

async function updateCompany(ctx: ReqCtx<CompanyUpdate>) {
  const { deps, tenant, body } = ctx;
  const companyId = tenant!.companyId;
  const tx = ctx.tx;
  const state = await routeStateOf(ctx, companyId);
  const route = state.route;
  // A write is refused, never dropped: the caller must not believe that
  // settings were saved for a route that has none.
  if (body.wps !== undefined && !wpsComputed(route)) {
    throw new ApiError("VALIDATION_FAILED", "these settings are not " +
      "available for this tenant's salary-file route", { field: "wps" });
  }
  const changed = Object.keys(body).filter((k) =>
    body[k as keyof CompanyUpdate] !== undefined).sort();
  const next = merged(await loadCompany(tx, companyId), body);
  if (changed.length === 0) return toCompany(next, state);
  await tx.query(
    `UPDATE companies SET name = $2, name_ar = $3, wps_employer_id = $4,
     wps_bank_routing = $5 WHERE id = $1`, [companyId, next.name,
      next.name_ar, next.wps_employer_id, next.wps_bank_routing]);
  await appendAudit(tx, { companyId, at: deps.now().toISOString(),
    actorUserId: ctx.user!.id, action: "company.updated",
    entityType: "company", entityId: companyId, data: { changed } });
  return toCompany(next, state);
}

/** Owner and MFA are the route's own gates (contract). */
async function setRoute(ctx: ReqCtx<WpsRouteUpdate>) {
  const companyId = ctx.tenant!.companyId;
  await setWpsRoute(ctx.tx, ctx.deps, { companyId,
    userId: ctx.user!.id, route: ctx.body.route });
  return toCompany(await loadCompany(ctx.tx, companyId),
    await wpsRouteState(ctx.tx, companyId));
}

export function registerCompanyRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getCompany", async (ctx) => {
    const id = ctx.tenant!.companyId;
    return toCompany(await loadCompany(ctx.tx, id),
      await routeStateOf(ctx, id));
  });
  register(app, deps, "updateCompany", updateCompany);
  register(app, deps, "setWpsRoute", setRoute);
}
