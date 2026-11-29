import {
  WPS_ROUTES,
  wpsComputed,
  wpsConfirmed,
  type WpsRoute,
} from "@payroll/engine";
import {
  REIMBURSEMENT_NOTE_UNCONFIRMED,
  REIMBURSEMENT_WPS_NOTE,
  SIF_STATEMENT,
  SIF_STATEMENT_UNCONFIRMED,
} from "@payroll/contract";
import type { Db } from "../db/db";
import { ApiError } from "../http/errors";

/**
 * The tenant's salary-file route (spec 2.5), read from its profile, and
 * whether anyone chose it. A company with no profile row has no route
 * chosen (or a NULL route, which signup writes): it is `unset` and read
 * as `required`, the safe default (the
 * value migration 2010 gives every existing company). A stored value
 * this code does not know is a loud error (never a quiet fallback): the
 * CHECK of migration 2013 makes it impossible unless the lists drift
 * apart, which a test pins.
 */
export interface RouteState {
  route: WpsRoute;
  /** False: no profile row, so `route` is the default, not a choice. */
  chosen: boolean;
}

export async function wpsRouteState(tx: Db, companyId: string):
  Promise<RouteState> {
  const [row] = await tx.query<{ wps_route: string | null }>(
    "SELECT wps_route FROM tenant_profile WHERE company_id = $1",
    [companyId]);
  // No row (a company older than migration 2018 that no backfill
  // reached) or a NULL route (made at signup): nobody chose one.
  if (row === undefined || row.wps_route === null) {
    return { route: "required", chosen: false };
  }
  const known = WPS_ROUTES.find((r) => r === row.wps_route);
  if (known === undefined) {
    throw new Error(`unknown salary-file route "${row.wps_route}"`);
  }
  return { route: known, chosen: true };
}

export async function wpsRouteOf(tx: Db, companyId: string):
  Promise<WpsRoute> {
  return (await wpsRouteState(tx, companyId)).route;
}

/**
 * The two kinds of stored file. `sif` is the file of a route whose
 * dates and file the engine computes (`required`, `unconfirmed`);
 * `plain` is the neutral one of `excluded`. One function maps a route to
 * its kind, so no handler decides it alone.
 */
export type FileKind = "sif" | "plain";

export const fileKindOf = (route: WpsRoute): FileKind =>
  wpsComputed(route) ? "sif" : "plain";

/**
 * The route a request needs, by file kind. `NOT_FOUND` for the other
 * kind, with no reason: the API does not say which route a tenant has
 * chosen or why a path is missing for it.
 */
export async function requireKind(tx: Db, companyId: string,
  want: FileKind): Promise<WpsRoute> {
  const route = await wpsRouteOf(tx, companyId);
  if (fileKindOf(route) !== want) throw new ApiError("NOT_FOUND");
  return route;
}

/**
 * The statement a SIF record carries for the route. The file text is
 * the same for both routes; only this line differs.
 */
export const sifStatementFor = (route: WpsRoute) => wpsConfirmed(route)
  ? SIF_STATEMENT : SIF_STATEMENT_UNCONFIRMED;

/**
 * The reimbursement note a run or payslip shows: the stored one for
 * `required`, the same with the not-confirmed fragment for
 * `unconfirmed`, and none for `excluded`.
 */
export function reimbursementNoteFor(route: WpsRoute,
  stored: string | null): typeof REIMBURSEMENT_WPS_NOTE |
  typeof REIMBURSEMENT_NOTE_UNCONFIRMED | null {
  if (stored === null || !wpsComputed(route)) return null;
  return wpsConfirmed(route) ? REIMBURSEMENT_WPS_NOTE
    : REIMBURSEMENT_NOTE_UNCONFIRMED;
}
