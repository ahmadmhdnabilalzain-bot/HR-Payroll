import type { DemoState } from "../../demo/state";

/**
 * The shell modes' own slice of the demo store. The pill's "dismissed"
 * choice lives here (it is a person's choice for the session and it
 * survives a reload with the story); the focus tunnel is a per-person
 * preference kept in prefs (focus.ts); the undo history is read from
 * the audit trail and keeps nothing of its own.
 */
export interface UxShellSlice {
  uxShell: { pillOff: boolean };
}

export const UXSHELL_INITIAL: UxShellSlice = { uxShell: { pillOff: false } };

export type UxShellAction = { type: "ux-pill"; off: boolean };

export const UXSHELL_ACTIONS = ["ux-pill"] as const;

export function reduceUxShell<S extends UxShellSlice>(s: S,
  a: UxShellAction): S {
  if (s.uxShell.pillOff === a.off) return s;
  return { ...s, uxShell: { ...s.uxShell, pillOff: a.off } };
}

/** Whether the pill is dismissed (false before the slice exists). */
export const pillOff = (s: Pick<DemoState, "uxShell">): boolean =>
  s.uxShell.pillOff;
