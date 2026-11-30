import type { WpsState } from "@payroll/tenant";

/**
 * The company's salary file route, as the browser demo keeps it (the
 * mock-mode backing of `PUT /v1/company/wps-route`). One slice in the
 * demo store: the route chosen on this screen, or null while none was
 * (the tenant's own route applies), and a log of each change. Nothing
 * else in the demo reads it, so the headline figures and the October
 * file do not move; the choice is what the page and its audit line
 * say.
 */
export const WPS_ROUTES: readonly WpsState[] = ["required", "excluded",
  "unconfirmed"];

export interface WpsRouteLog {
  seq: number;
  from: WpsState;
  to: WpsState;
  by: string;
  /** ISO instant on the demo's clock. */
  on: string;
}

export interface WpsRouteSlice {
  wpsRoute: { chosen: WpsState | null; log: WpsRouteLog[] };
}

export const WPS_ROUTE_INITIAL: WpsRouteSlice = {
  wpsRoute: { chosen: null, log: [] } };

export type WpsRouteAction = { type: "wps-route-set"; from: WpsState;
  to: WpsState; by: string; on: string };

type Host = WpsRouteSlice & { role: string; readOnly: boolean };

/** HR and the General manager (the owner's seat) may change it. */
export const mayChangeRoute = (s: { role: string; readOnly: boolean }):
  boolean => !s.readOnly && (s.role === "hr" || s.role === "gm");

/** A refused or same-value change leaves the state as it was. */
export function reduceWpsRoute<S extends Host>(s: S, a: WpsRouteAction): S {
  if (!mayChangeRoute(s) || a.from === a.to) return s;
  if (!WPS_ROUTES.includes(a.to) || !WPS_ROUTES.includes(a.from)) return s;
  const log = s.wpsRoute.log;
  return { ...s, wpsRoute: { chosen: a.to, log: [...log,
    { seq: log.length + 1, from: a.from, to: a.to, by: a.by, on: a.on }] } };
}
