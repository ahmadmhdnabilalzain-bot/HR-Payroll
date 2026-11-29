import { deepFreeze } from "../freeze";
import { DEADLINE_PACKS, WPS_PARAM_KEYS } from "../rules/deadlines-pack";
import type { RulePack } from "../rules/types";
import type { Traced } from "../trace-types";
import { wpsDeadline, type WpsDeadline } from "./dates";

/**
 * The salary-file route of a tenant (tenant-configuration spec 2.5).
 * The engine states no value as lawful: it only follows the route the
 * tenant's configuration sets. The names match `payroll.wps` in
 * `@payroll/tenant` and `wpsRoute` in the contract (a test pins both).
 */
export const WPS_ROUTES = ["required", "excluded", "unconfirmed"] as const;
export type WpsRoute = (typeof WPS_ROUTES)[number];

/**
 * The one rule over the three values: WPS dates, fines, the file
 * obligation and the WPS wording are computed or emitted only for
 * `required`. `excluded` and `unconfirmed` give the same result here and
 * stay different values, so a caller can still tell them apart.
 */
export function wpsComputed(route: WpsRoute): boolean {
  switch (route) {
    case "required":
      return true;
    case "excluded":
    case "unconfirmed":
      return false;
  }
}

/**
 * The deadline packs for a route. `required` is `DEADLINE_PACKS` itself
 * (the same objects); any other route gets the packs without the WPS
 * params (dates and unsourced fine figures), so nothing downstream can
 * read one by mistake.
 */
export function deadlinePacksFor(route: WpsRoute,
  packs: readonly RulePack[] = DEADLINE_PACKS): readonly RulePack[] {
  if (wpsComputed(route)) return packs;
  return deepFreeze(packs.map((p) => ({ ...p, params: Object.fromEntries(
    Object.entries(p.params).filter(([k]) => !WPS_PARAM_KEYS.includes(k))),
  })));
}

/** The WPS deadline of a period: a value only when the route is required. */
export type WpsDeadlineFor =
  | { route: "required"; deadline: Traced<WpsDeadline> }
  | { route: "excluded" | "unconfirmed"; deadline: null };

export function wpsDeadlineFor(route: WpsRoute, year: number, month: number,
  packs: readonly RulePack[] = DEADLINE_PACKS): WpsDeadlineFor {
  if (wpsComputed(route)) {
    return { route: "required",
      deadline: wpsDeadline(year, month, packs) };
  }
  return { route: route as "excluded" | "unconfirmed", deadline: null };
}
