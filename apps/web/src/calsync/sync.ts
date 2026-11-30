import { addDays, calsyncPlan, calsyncRemoteUid, type CalsyncLeave,
  type CalsyncPlan, type CalsyncRemote } from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { COMPANY, isConnected, settingOf, type DemoEvent } from "./state";

/** Booked leave only: waiting, declined and withdrawn are not shared.
 * No leave type and no reason is read here. */
export function leaveOf(d: DemoData, s: DemoState): CalsyncLeave[] {
  return requestRows(d, s).filter((r) => r.state === "booked")
    .map((r) => ({ uid: r.id, personId: r.employeeId,
      start: r.startDate, end: r.endDate }));
}

export const everyoneOf = (d: DemoData): string[] =>
  d.people.people().map((p) => p.id);

/** The people the Demo calendar is connected for. */
export function syncedPeople(d: DemoData, s: DemoState): string[] {
  const all = everyoneOf(d);
  return all.filter((id) => isConnected(s.calsync, id, all));
}

/** Two busy events another calendar already holds for a person, a few
 * days after the demo's today (fictional, the same for everyone). */
export function demoSeed(personId: string, asOf: string): DemoEvent[] {
  return [3, 10].map((n, i) => ({ uid: `ext-${personId}-${i + 1}`,
    personId, start: addDays(asOf, n), end: addDays(asOf, n),
    deleted: false }));
}

export interface SyncResult { plan: CalsyncPlan; people: string[] }

/** What a sync run would do now. Pure: nothing is written. */
export function planSync(d: DemoData, s: DemoState): SyncResult {
  const people = syncedPeople(d, s);
  const set = new Set(people);
  const c = s.calsync;
  const leave = leaveOf(d, s).filter((l) => set.has(l.personId));
  const remote: CalsyncRemote[] = c.remote.filter((e) =>
    set.has(e.personId));
  const mapping = Object.fromEntries(Object.entries(c.mapping)
    .filter(([, m]) => set.has(m.personId)));
  return { people, plan: calsyncPlan(leave, remote, mapping,
    settingOf(c).direction) };
}

export { calsyncRemoteUid, COMPANY };
