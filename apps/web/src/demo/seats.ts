import { grantOf, type GrantId } from "../nav/seats";
import { registry } from "../kernel/registry";
import { featureOn, type FeatureId } from "../feature-switch/mirror";
import type { DemoData } from "./data/types";
import type { Role } from "./state";

/**
 * Who holds which seat in the demo company (nav/seats.ts). These are
 * EXISTING employees given an extra seat, not new people: the roster,
 * the payroll lines and every headline figure stay as they were (31
 * people). Each holder signs in as themselves, with the seat on top.
 * The insurer seats (agency administrator, claims and underwriting
 * staff) have no holder: a bank's demo has no such staff.
 *
 * The id is the roster's employee id; `job` is the roster's job key the
 * test compares, so a renumbered roster fails loudly, not silently.
 */
export interface SeatHolder {
  id: string;
  job: string;
  grants: readonly GrantId[];
  /** The Setup switch the seat belongs to. Off: the seat is not offered
   * at sign-in (the role menu keeps the default seats). */
  feature?: FeatureId;
}

export const SEAT_HOLDERS: readonly SeatHolder[] = [
  { id: "emp-026", job: "finance-manager",
    grants: ["finance_officer"] },
  { id: "emp-027", job: "accountant", grants: ["accountant"] },
  { id: "emp-020", job: "archive-clerk", grants: ["pro_coordinator"] },
  { id: "emp-002", job: "executive-assistant",
    grants: ["office_admin"] },
  { id: "emp-024", job: "compliance-officer",
    grants: ["compliance_officer"] },
  { id: "emp-031", job: "systems-engineer",
    grants: ["fleet_manager"] },
  { id: "emp-029", job: "hr-officer", grants: ["recruiter"] },
  { id: "emp-003", job: "branch-manager", grants: ["branch_manager"] },
  { id: "emp-004", job: "branch-manager", grants: ["branch_manager"] },
  { id: "emp-025", job: "aml-analyst", grants: ["auditor_readonly"] },
];

/** Every seat holder on offer: the base list, then each module's (its
 * seats go with its folder), less the seats whose Setup switch is off.
 * Read at call time: the registry builds on first use, and the switch
 * mirror is written on each render. */
export function allSeatHolders(): readonly SeatHolder[] {
  return [...SEAT_HOLDERS,
    ...registry().modules.flatMap((m) => m.seats?.() ?? [])]
    .filter((h) => h.feature === undefined || featureOn(h.feature));
}

/** The seat holders who are on this company's roster, by id. */
export function seatHolders(d: DemoData): Record<string, GrantId[]> {
  const out: Record<string, GrantId[]> = {};
  for (const h of allSeatHolders()) {
    if (d.people.person(h.id) !== null) out[h.id] = [...h.grants];
  }
  return out;
}

/** The base role a seat is held on: a branch manager is a manager. */
export function seatRole(grants: readonly GrantId[]): Role {
  return grants.some((g) => grantOf(g).baseRole === "manager")
    ? "manager" : "employee";
}
