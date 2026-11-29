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
 * The said-once fragment of the `unconfirmed` route (register SP01):
 * every string made for that route that names the route's rules carries
 * it. It claims nothing either way. The contract holds the same text (a
 * test pins both).
 */
export const ROUTE_NOT_CONFIRMED =
  "Whether the Wage Protection System applies to the company is not " +
  "confirmed; the company decides.";

/** The short tag put after a label of the `unconfirmed` route. */
export const NOT_CONFIRMED_TAG = "not confirmed";

/**
 * The one rule over the three values: dates, alert dates, fines and the
 * file obligation are computed for `required` and `unconfirmed` (a
 * missed deadline costs more than an extra alert). Only `excluded`
 * hides them. The three values stay different values.
 */
export function wpsComputed(route: WpsRoute): boolean {
  switch (route) {
    case "required":
    case "unconfirmed":
      return true;
    case "excluded":
      return false;
  }
}

/**
 * True only for `required`. A caller that shows a string for a computed
 * route asks this too, and adds `ROUTE_NOT_CONFIRMED` when it is false.
 */
export function wpsConfirmed(route: WpsRoute): boolean {
  switch (route) {
    case "required":
      return true;
    case "excluded":
    case "unconfirmed":
      return false;
  }
}

/**
 * The deadline packs for a route. `required` and `unconfirmed` are
 * `DEADLINE_PACKS` itself (the same objects); `excluded` gets the packs
 * without the params of those dates and fines, so nothing downstream
 * can read one by mistake.
 */
export function deadlinePacksFor(route: WpsRoute,
  packs: readonly RulePack[] = DEADLINE_PACKS): readonly RulePack[] {
  if (wpsComputed(route)) return packs;
  return deepFreeze(packs.map((p) => ({ ...p, params: Object.fromEntries(
    Object.entries(p.params).filter(([k]) => !WPS_PARAM_KEYS.includes(k))),
  })));
}

/**
 * The deadline of a period. `required` has a value. `unconfirmed` has
 * the same value with each trace label tagged, and a `note` that says it
 * is not confirmed. `excluded` has none.
 */
export type WpsDeadlineFor =
  | { route: "required"; deadline: Traced<WpsDeadline> }
  | { route: "unconfirmed"; deadline: Traced<WpsDeadline>; note: string }
  | { route: "excluded"; deadline: null };

export function wpsDeadlineFor(route: WpsRoute, year: number, month: number,
  packs: readonly RulePack[] = DEADLINE_PACKS): WpsDeadlineFor {
  switch (route) {
    case "required":
      return { route, deadline: wpsDeadline(year, month, packs) };
    case "unconfirmed": {
      const d = wpsDeadline(year, month, packs);
      return { route, note: ROUTE_NOT_CONFIRMED, deadline: {
        value: d.value, trace: d.trace.map((l) => ({ ...l,
          label: `${l.label} (${NOT_CONFIRMED_TAG})` })) } };
    }
    case "excluded":
      return { route, deadline: null };
  }
}
