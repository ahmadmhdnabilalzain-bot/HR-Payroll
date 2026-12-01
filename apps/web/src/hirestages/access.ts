import type { Role } from "../demo/state";

/**
 * Who sees what of the stage sets (spec section 6, as recruiting's
 * rightsFor). HR edits the sets and moves candidates; the General
 * manager reads them; a hiring manager sees the custom columns only for
 * a requisition they own. Everyone else sees the standard pipeline and
 * no stage editor at all.
 */

export type StageSeat = "edit" | "read" | null;

/** The stage editor's seat: HR edits (read only in a read-only view),
 * the General manager reads, every other role is outside the page. */
export function stageSeat(role: Role, readOnly: boolean): StageSeat {
  if (role === "hr") return readOnly ? "read" : "edit";
  if (role === "gm") return "read";
  return null;
}

/** May the viewer see the custom columns of a requisition? `own` says
 * the viewer is its hiring manager (or the one who raised it). */
export function mayShowColumns(role: Role, own: boolean): boolean {
  if (role === "hr" || role === "gm") return true;
  return role === "manager" && own;
}
