import type { Role } from "../../demo/state";

/**
 * Who may open what (spec section 0). Pure, so a test reads it without
 * a screen. The chairman signs in as role `gm` with `readOnly`: every
 * check reads both, because a path no area names is open to everyone.
 */
export interface Who {
  role: Role;
  readOnly: boolean;
}

/** HR and the General manager, not the chairman's read-only board. */
export const isOffice = (w: Who): boolean =>
  !w.readOnly && (w.role === "hr" || w.role === "gm");

/** HR only: keeps drafts and settings. */
export const isHr = (w: Who): boolean => !w.readOnly && w.role === "hr";

/** The General manager reads shared drafts in full. */
export const readsSharedInFull = (w: Who): boolean =>
  !w.readOnly && w.role === "gm";

/** The chairman's board reads shared drafts as totals only. */
export const readsSharedTotals = (w: Who): boolean =>
  w.readOnly && w.role === "gm";

/** May the person open the shared drafts page at all? */
export const readsShared = (w: Who): boolean =>
  readsSharedInFull(w) || readsSharedTotals(w);

/** Who may decide a proposal: the General manager (never read-only). */
export const decidesProposals = (w: Who): boolean =>
  !w.readOnly && w.role === "gm";
