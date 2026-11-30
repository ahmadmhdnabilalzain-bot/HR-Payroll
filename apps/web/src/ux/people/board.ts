import { ROUTE_SAMPLES, ROUTE_SCENARIO_AWAY, type RouteSample,
  type SignRole } from "@payroll/demo-data";
import type { DemoData } from "../../demo/data/types";
import type { DemoState } from "../../demo/state";
import { holderOf } from "../../item/owners";
import { awayToday } from "../../okr/store";
import type { DelegateCtx } from "./model";

/**
 * What the board reads from the company: the sample queue, who holds
 * each seat, who is away or gone. The seats and the away list are the
 * same facts the routing page uses; nothing live is moved.
 */
export function ctxFor(d: DemoData, s: DemoState, about: string)
  : DelegateCtx {
  const away = new Set([...awayToday(d, s), ...ROUTE_SCENARIO_AWAY]);
  const gone = new Set<string>(d.people.people().filter((x) =>
    x.leftOn !== null && x.leftOn <= d.people.asOf).map((x) => x.id));
  return { away, gone, holderOf: (r: SignRole) => holderOf(d, r, about) };
}

/** The sample steps the board shows (the ones with a chain to fill). */
export const SAMPLES: readonly RouteSample[] = ROUTE_SAMPLES.filter((x) =>
  x.chain.length > 0);

/** People to choose from: seat holders, the asker, and who is away. */
export function trayOf(d: DemoData, s: DemoState): string[] {
  const ids = new Set<string>();
  for (const x of SAMPLES) {
    for (const r of x.chain) {
      const h = holderOf(d, r, x.aboutId);
      if (h !== null) ids.add(h);
    }
    const stand = holderOf(d, "hr-officer", x.aboutId);
    if (stand !== null) ids.add(stand);
    ids.add(x.makerId);
  }
  for (const id of ROUTE_SCENARIO_AWAY) ids.add(id);
  for (const id of awayToday(d, s)) ids.add(id);
  return [...ids].filter((id) => d.people.person(id) !== null).slice(0, 12);
}

/** The key a step is dropped by: the request and the role on it. */
export const stepKey = (id: string, role: SignRole): string =>
  `${id}:${role}`;
export const parseKey = (k: string): { id: string; role: SignRole } => {
  const i = k.lastIndexOf(":");
  return { id: k.slice(0, i), role: k.slice(i + 1) as SignRole };
};
