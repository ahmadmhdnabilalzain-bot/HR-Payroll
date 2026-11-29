import type { DemoState, Role } from "../../demo/state";

/**
 * Who opens what (spec section 9), pure. IT sees no pay: every page
 * refuses the IT manager. A manager has the team's lattice without
 * pay; an employee has own pages; the finance officer seat has the
 * liability ticker and the recurring finder as totals only (never one
 * person's pay), and nothing else.
 */
export type IpPage = "liability" | "wps" | "holdback" | "recurring" |
  "slider" | "lattice" | "dependants" | "travel" | "settings" | "finding";

export interface IpViewer {
  role: Role;
  me: string;
  readOnly: boolean;
  /** The finance officer seat is held (totals only). */
  finance: boolean;
}

export function viewerOf(s: Pick<DemoState, "role" | "readOnly" |
  "seatGrants">, me: string): IpViewer {
  return { role: s.role, me, readOnly: s.readOnly,
    finance: s.seatGrants.includes("finance_officer") };
}

const OFFICE = (v: IpViewer): boolean => v.role === "hr" || v.role === "gm";

/** May the viewer open the page at all (person-level cuts come later). */
export function canOpen(v: IpViewer, page: IpPage): boolean {
  if (v.role === "it") return false;
  switch (page) {
    case "liability":
    case "recurring": return OFFICE(v) || v.finance;
    case "wps":
    case "settings":
    case "finding": return OFFICE(v);
    case "holdback":
    case "slider":
    case "dependants":
    case "travel": return OFFICE(v) || v.role === "employee";
    case "lattice": return true;
  }
}

/** The finance seat reads company totals, never one person's pay. */
export const seesPerson = (v: IpViewer): boolean => OFFICE(v);

/** May the viewer change things (the chairman's board reads only). */
export const canAct = (v: IpViewer): boolean => !v.readOnly;

/** Sign-off is the General manager's; HR prepares and records. */
export const canSign = (v: IpViewer): boolean => !v.readOnly &&
  v.role === "gm";
