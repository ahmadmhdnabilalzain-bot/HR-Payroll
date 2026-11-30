import type { DemoData } from "../demo/data/types";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";

/**
 * Who may do what in Engagement, pure. HR builds surveys, closes them
 * and moderates the wall; HR and the General manager read results (as
 * teams, under the group-size rule); every working seat answers its own
 * surveys and gives recognition. The chairman's read-only board changes
 * nothing.
 */
export interface Viewer {
  role: Role;
  me: string;
  readOnly: boolean;
}

export const viewerOf = (d: DemoData, s: DemoState): Viewer => ({
  role: s.role, me: personFor(d, s.role), readOnly: s.readOnly });

export const canBuild = (v: Viewer): boolean => v.role === "hr" &&
  !v.readOnly;
export const canReadResults = (v: Viewer): boolean => v.role === "hr" ||
  v.role === "gm";
export const canAnswer = (v: Viewer): boolean => !v.readOnly;
export const canGive = (v: Viewer): boolean => !v.readOnly;
export const canModerate = (v: Viewer): boolean => v.role === "hr" &&
  !v.readOnly;
