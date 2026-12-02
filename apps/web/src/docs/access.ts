import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import type { DocRecord, Viewer } from "./types";

/**
 * Who may open what. The same rules the real product enforces on the
 * server; here they run in the browser, so a hand-typed link meets
 * them too.
 *
 * - An employee: their own papers (pay ones too), the policies.
 * - A line manager: their own, and their team's papers that carry no
 *   pay (identity, claims, cases, IT files), the policies.
 * - HR and the General manager (and the chairman, read only): all.
 * - IT: IT files and the policies, and their own papers like anyone's;
 *   never another person's personal or pay paper.
 * Everyone's own papers come first: the holder may open, show the
 * number and add a version (HR may for anyone).
 */
type Subject = Pick<DocRecord, "cls" | "holderId">;

/** The people a line manager's team holds (their approver reports). */
export function teamOf(d: DemoData, id: string): string[] {
  return d.people.people().filter((x) => x.approverId === id &&
    x.id !== id).map((x) => x.id);
}

export function viewerOf(d: DemoData, s: Pick<DemoState, "role" |
  "readOnly">): Viewer {
  const id = personFor(d, s.role);
  return { role: s.role, id, readOnly: s.readOnly,
    teamIds: s.role === "manager" ? teamOf(d, id) : [] };
}

/** The role a person signs in as (for the share check). */
export function roleOfPerson(d: DemoData, id: string): Role {
  const p = d.people.personas();
  if (id === p.hrId) return "hr";
  if (id === p.gmId) return "gm";
  if (id === p.itId) return "it";
  if (id === p.managerId) return "manager";
  return teamOf(d, id).length > 0 ? "manager" : "employee";
}

export function viewerFor(d: DemoData, id: string): Viewer {
  const role = roleOfPerson(d, id);
  return { role, id, readOnly: false,
    teamIds: role === "manager" ? teamOf(d, id) : [] };
}

export function mayOpen(v: Viewer, doc: Subject): boolean {
  if (v.role === "hr" || v.role === "gm") return true;
  if (doc.cls === "policy") return true;
  const own = doc.holderId !== null && doc.holderId === v.id;
  if (doc.cls === "company") return false;
  if (own) return true;
  if (v.role === "it") return doc.cls === "it";
  if (v.role === "manager" && doc.holderId !== null &&
    v.teamIds.includes(doc.holderId)) return doc.cls !== "pay";
  return false;
}

const editor = (v: Viewer, doc: Subject): boolean => !v.readOnly &&
  (v.role === "hr" || (doc.holderId !== null && doc.holderId === v.id));

/** HR, or the holder: Show number is one tap and is logged. */
export const mayReveal = (v: Viewer, doc: DocRecord): boolean =>
  doc.sensitive && doc.number !== null && mayOpen(v, doc) &&
  editor(v, doc);

/** A new version: HR for anyone, the holder for their own papers. */
export const mayReplace = (v: Viewer, doc: DocRecord): boolean =>
  doc.cls !== "policy" && mayOpen(v, doc) && editor(v, doc);

/** Send it in-app to a colleague: anyone who may open it (not read
 * only, not IT's personal papers, which they cannot open anyway). */
export const mayShare = (v: Viewer, doc: DocRecord): boolean =>
  !v.readOnly && mayOpen(v, doc);

/** The original file (not the watermarked copy): HR and the GM. */
export const mayOriginal = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm";

/** A letter not yet issued (a draft) is taken by HR and the GM only: the
 * employee it is about never downloads it, in any form. Issued documents
 * keep their own rules (the watermarked copy, mayOriginal). */
export const mayDownload = (v: Viewer, doc: DocRecord): boolean =>
  !doc.draft || mayOriginal(v);

/** HR and the GM see who has opened a document. */
export const mayAudit = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm";

/** Colleagues the viewer may send this document to: each of them may
 * open it themselves, so nothing is shared past its rules. */
export function recipients(d: DemoData, v: Viewer, doc: DocRecord):
  { id: string; name: string; ok: boolean }[] {
  return d.people.people().filter((x) => x.id !== v.id &&
    x.status !== "left").map((x) => ({ id: x.id, name: x.name.en,
    ok: mayOpen(viewerFor(d, x.id), doc) }));
}

/** A number with all but its last four characters hidden. */
export function maskNumber(n: string): string {
  const keep = Math.min(4, Math.max(2, Math.floor(n.length / 3)));
  return n.slice(0, n.length - keep).replace(/[A-Za-z0-9]/g, "•") +
    n.slice(-keep);
}
