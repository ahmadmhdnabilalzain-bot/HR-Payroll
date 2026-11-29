import type { DemoData } from "../demo/data/types";

/**
 * Where a person works (24bk, ruling 24bj point 5). Logging attendance
 * in the app (a selfie, the place and the time, as the clock module
 * already takes them) are for people who work from home. Office staff's
 * time comes from device punches that the client's own attendance
 * system sends, connected for each client.
 *
 * There is no stored field for it in the demo data and the data files
 * are not edited, so the value is read from what exists:
 * - the clock seed's person who logs attendance by phone (the employee
 *   persona, `clock.startsNotIn`): remote;
 * - anyone in a team the work-from-home rule covers
 *   (`files.clock.wfh()`): hybrid;
 * - everyone else: office.
 */
export type WorkMode = "office" | "remote" | "hybrid";

export function workModeOf(d: DemoData, employeeId: string): WorkMode {
  if (d.clock.startsNotIn(employeeId)) return "remote";
  const wfh = d.files.clock.wfh();
  return wfh.some((r) => r.employeeId === employeeId && r.allowed > 0)
    ? "hybrid" : "office";
}

/** May this person log attendance in the app? */
export const checksInInApp = (d: DemoData, employeeId: string): boolean =>
  workModeOf(d, employeeId) !== "office";
