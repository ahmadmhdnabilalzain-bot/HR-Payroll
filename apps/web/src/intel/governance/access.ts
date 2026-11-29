import type { DemoData } from "../../demo/data/types";
import type { DemoState, Role } from "../../demo/state";
import type { GrantId } from "../../nav/seats";
import { personFor } from "../../demo/time-off";
import { moduleOn } from "./modules";

/**
 * Who may use which module (spec 1 to 7). The rule is enforced here, in
 * the pages and in the item resolver, not by the route alone: the item
 * page's own `mayView` lets a subject open an item about themselves.
 *
 * - HR manager and General manager use every module.
 * - A finance officer seat reads and settles payroll checks.
 * - The chairman's read-only seat reads approval speed, nothing else.
 * - IT, a team manager, an employee and every other seat: nothing.
 * - A read-only seat never acts.
 */
export interface GovViewer {
  role: Role;
  me: string;
  grants: readonly GrantId[];
  readOnly: boolean;
}

export const viewerOf = (d: DemoData, s: Pick<DemoState, "role" | "meId" |
  "seatGrants" | "readOnly">): GovViewer => ({ role: s.role,
  me: s.meId ?? personFor(d, s.role), grants: s.seatGrants,
  readOnly: s.readOnly });

const office = (v: GovViewer): boolean => !v.readOnly &&
  (v.role === "hr" || v.role === "gm");

export type GovModuleKey = "fraud" | "stepup" | "passport" | "binder" |
  "latency" | "routing" | "lawwatch" | "settings";

/** Would this seat reach the module if it were switched on? */
function seatMay(v: GovViewer, m: GovModuleKey): boolean {
  if (v.readOnly) return m === "latency" &&
    v.grants.includes("chairman_readonly");
  if (office(v)) return true;
  return m === "fraud" && v.grants.includes("finance_officer");
}

/** May this person open the module's pages? (The module is switched on.) */
export const canOpen = (v: GovViewer, m: GovModuleKey): boolean =>
  seatMay(v, m) && (m === "settings" || moduleOn(m));

/**
 * What a page shows: "ok", "off" (the seat may, the tenant has it off) or
 * "no" (not this seat: it learns nothing about the tenant's switches).
 */
export function gate(v: GovViewer, m: GovModuleKey): "ok" | "off" | "no" {
  if (!seatMay(v, m)) return "no";
  return m === "settings" || moduleOn(m) ? "ok" : "off";
}

/** May this person act (settle, sign off, dispatch, change)? */
export const canAct = (v: GovViewer, m: GovModuleKey): boolean =>
  !v.readOnly && canOpen(v, m);
