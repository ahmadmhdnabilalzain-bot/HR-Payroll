import type { Role } from "../demo/state";

/**
 * Who sees pay benchmarks, pure. HR and the General manager only (the
 * chairman's read-only board is the General manager's seat: it reads,
 * and changes nothing). The IT manager, an employee and a line manager
 * see no band, no compa-ratio, no position and no gap.
 */
export interface Viewer {
  role: Role;
  readOnly: boolean;
}

export const canSee = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm";

/** Import, replace and clear: HR or the General manager, not the
 * chairman's board. */
export const canImport = (v: Viewer): boolean => canSee(v) && !v.readOnly;
