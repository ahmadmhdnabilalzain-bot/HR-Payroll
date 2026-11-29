import type { GrantId } from "../../nav/seats";
import { grantsOpen } from "../../nav/seats";

/**
 * Who sees what in the pack, pure. Employees see only their own; a
 * manager their team's non-pay; HR and the General manager all the
 * module holds; the IT manager none of the people-insight pages (only
 * their own roll-call answer). The chairman's board is read only and
 * reaches an area only through a grant (nav/seats.ts).
 */
export interface Viewer {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  me: string;
  readOnly: boolean;
  grants: readonly GrantId[];
  /** Direct reports of the viewer (a manager's team). */
  reports: ReadonlySet<string>;
}

export const isOffice = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm";

/** May the viewer act (not the read-only chairman board)? */
export const mayAct = (v: Viewer): boolean => !v.readOnly;

/** A person's record is the viewer's own, their team's, or all. */
export function mayOpenPerson(v: Viewer, id: string): boolean {
  if (v.role === "it") return id === v.me;
  if (isOffice(v)) return true;
  return id === v.me || (v.role === "manager" && v.reports.has(id));
}

/** The bus-factor list: office, managers (their team), the chairman. */
export const seesBusFactor = (v: Viewer): boolean =>
  isOffice(v) || v.role === "manager" ||
  (v.readOnly && grantsOpen(v.grants, "intel.bus-factor"));

export const seesInsight = (v: Viewer): boolean =>
  isOffice(v) || v.role === "manager";

/** The module id behind each page of `#/intel/<page>`. */
export const PAGE_MODULE: Readonly<Record<string, string>> = {
  "bus-factor": "bus-factor", skills: "skills", ramp: "ramp",
  "one-on-one": "one-on-one", "role-creep": "role-creep",
  contractors: "contractors", clash: "clash", housing: "housing",
  ppe: "ppe", "roll-call": "roll-call",
};

/** May this person open the page at all (each page also cuts rows)? */
export function mayOpenPage(page: string, v: Viewer): boolean {
  switch (page) {
    case "bus-factor": return seesBusFactor(v);
    case "skills":
    case "ppe": return v.role !== "it";
    case "ramp":
    case "one-on-one": return v.role !== "it";
    case "role-creep":
    case "clash": return seesInsight(v);
    case "contractors":
    case "housing": return isOffice(v);
    case "roll-call": return true;
    case "settings": return v.role === "hr";
    default: return false;
  }
}

export const seesContractors = (v: Viewer): boolean => isOffice(v);
export const seesHousing = (v: Viewer): boolean => isOffice(v);
export const mayStartRollCall = (v: Viewer): boolean =>
  isOffice(v) && mayAct(v);
