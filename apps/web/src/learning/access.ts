import type { Role } from "../demo/state";

/**
 * Who sees and does what, pure. HR and the General manager see the
 * whole company; a manager sees their own team (the people whose
 * requests they decide) and nobody else; an employee sees their own
 * learning. The IT role has no page here, and the chairman's read only
 * board changes nothing. Nobody decides their own completion.
 */
export interface Viewer {
  role: Role;
  me: string;
  readOnly: boolean;
  /** The people who report to the viewer (a manager's team). */
  team: ReadonlySet<string>;
}

export const isOffice = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm";

/** May the role open Learning at all? */
export const mayOpen = (v: Viewer): boolean => v.role !== "it";

/** May the viewer see this person's learning? */
export function canSeePerson(v: Viewer, id: string): boolean {
  if (!mayOpen(v)) return false;
  if (id === v.me || isOffice(v)) return true;
  return v.role === "manager" && v.team.has(id);
}

/** The people HR or a manager may assign to, nudge or confirm for. */
export function canManage(v: Viewer, id: string): boolean {
  if (v.readOnly || !mayOpen(v)) return false;
  if (isOffice(v)) return true;
  return v.role === "manager" && v.team.has(id);
}

/** Assign (course, path), see the catalogue's other side. */
export const canAssignAny = (v: Viewer): boolean =>
  !v.readOnly && (isOffice(v) || (v.role === "manager" && v.team.size > 0));

/** Whole-company assignment is for HR and the General manager. */
export const canAssignCompany = (v: Viewer): boolean =>
  !v.readOnly && isOffice(v);

/** Confirm or decline a completion: a manager of the person, HR or the
 * General manager, never the person themselves. */
export const canDecide = (v: Viewer, personId: string): boolean =>
  personId !== v.me && canManage(v, personId);

/** Add a certificate: the person, or anyone who manages them. */
export const canAddCert = (v: Viewer, personId: string): boolean =>
  !v.readOnly && mayOpen(v) && (personId === v.me ||
    canManage(v, personId));
