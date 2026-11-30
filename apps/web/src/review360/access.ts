import type { Role } from "../demo/state";

/**
 * Who sees and changes what in 360 feedback and the nine-box, pure.
 *  - HR and the General manager: everything. Only HR opens or closes a
 *    cycle and releases results; HR or the GM signs the grid off.
 *  - A manager: their team (everyone below them in the line). They
 *    choose raters for them, read their aggregate and place them in
 *    the grid as a draft. They are always the named manager rater.
 *  - A person: suggests raters for themself, answers requests, and
 *    reads their own 360 result only once HR has released it. Never the
 *    nine-box, never who rated them.
 *  - The IT manager and the read-only chairman: none of it.
 */
export interface Viewer {
  role: Role;
  me: string;
  readOnly: boolean;
  /** The people above a person in the line, nearest first. */
  chainOf(personId: string): readonly string[];
}

const office = (v: Viewer): boolean => !v.readOnly &&
  (v.role === "hr" || v.role === "gm");

const leads = (v: Viewer, id: string): boolean => !v.readOnly &&
  v.role === "manager" && id !== v.me && v.chainOf(id).includes(v.me);

export const mayRun = (v: Viewer): boolean => !v.readOnly && v.role === "hr";

export const maySeeCycles = (v: Viewer): boolean => office(v) ||
  v.role === "manager" && !v.readOnly;

export const mayChoose = (v: Viewer, subjectId: string): boolean =>
  v.me !== subjectId && (office(v) || leads(v, subjectId));

export const maySuggest = (v: Viewer, subjectId: string): boolean =>
  !v.readOnly && v.role !== "it" && v.me === subjectId;

/** Names of confirmed raters for the subject: never to the subject. */
export const maySeeRaters = (v: Viewer, subjectId: string): boolean =>
  v.me !== subjectId && (office(v) || leads(v, subjectId));

export function maySeeResult(v: Viewer, subjectId: string,
  released: boolean): boolean {
  if (v.role === "it" || v.readOnly) return false;
  if (v.me === subjectId) return released;
  return office(v) || leads(v, subjectId);
}

/** Open the nine-box at all, and for whom. */
export const mayNineBox = (v: Viewer, personId: string): boolean =>
  v.me !== personId && (office(v) || leads(v, personId));

export const mayPlace = (v: Viewer, personId: string,
  signed: boolean): boolean => mayNineBox(v, personId) &&
  (office(v) || !signed);

export const maySignOff = (v: Viewer): boolean => office(v);

/** May the viewer open the nine-box page itself (the tab, the area)? */
export const mayOpenGrid = (v: Viewer): boolean => office(v) ||
  v.role === "manager" && !v.readOnly;
