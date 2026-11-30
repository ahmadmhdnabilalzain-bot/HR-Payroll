import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { type Basis, sheetKey } from "./calc";
import { CLIENTS, PROJECTS, SEED_ENTRIES } from "./seed";
import { isSigned } from "./state";
import type { BillClient, BillEntry, BillProject } from "./types";

/**
 * What the screens read: the seeded hours and the logged ones together,
 * the roles that may see or act, and the basis the calculation counts
 * under. The IT manager sees no billing at all (it holds pay); a person
 * sees only their own hours; HR, the General manager and managers see
 * every project.
 */
export const entriesOf = (s: Pick<DemoState, "billLogs">): BillEntry[] =>
  [...SEED_ENTRIES, ...s.billLogs];

export const seesBilling = (role: Role): boolean => role !== "it";
export const seesAll = (role: Role): boolean => role === "hr" ||
  role === "gm" || role === "manager";

type Acting = Pick<DemoState, "role" | "readOnly">;
/** Sign off a person's month of hours: HR, the General manager, a
 * manager. */
export const maySign = (s: Acting): boolean => seesAll(s.role) &&
  s.readOnly !== true;
/** Make, hand over and withdraw draft invoice records. */
export const mayDraft = (s: Acting): boolean =>
  (s.role === "hr" || s.role === "gm") && s.readOnly !== true;
/** Log hours: anyone who sees billing, for themselves (HR and the
 * General manager for anyone). */
export const mayLog = (s: Acting): boolean => seesBilling(s.role) &&
  s.readOnly !== true;

export const projectsFor = (): readonly BillProject[] => PROJECTS;
export const clientOf = (id: string): BillClient | undefined =>
  CLIENTS.find((c) => c.id === id);
export const projectOf = (id: string): BillProject | undefined =>
  PROJECTS.find((p) => p.id === id);

/** The entries a viewer may read: all, or only their own. */
export function visibleEntries(d: DemoData, s: DemoState):
  BillEntry[] {
  if (!seesBilling(s.role)) return [];
  if (seesAll(s.role)) return entriesOf(s);
  const me = personFor(d, s.role);
  return entriesOf(s).filter((e) => e.employeeId === me);
}

export function basisOf(d: DemoData, s: DemoState, period: string,
  signedOnly: boolean): Basis {
  return { period, signedOnly,
    signed: (id, p) => isSigned(s, sheetKey(id, p)),
    person: (id) => ({ id, jobKey: d.grades.roleOf(id)?.jobKey ?? "" }) };
}
