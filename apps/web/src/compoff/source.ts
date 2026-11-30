import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { visibleIds } from "../demo/time-off";
import { DEFAULT_VALID_DAYS, earn, fits, ledgerOf, type Grant, type Ledger,
  type Use, type WorkDay } from "./earn";
import { usesOf } from "./state";

/**
 * The punches on holidays and rest days of the sample company, before
 * the demo's today (FICTIONAL). Who they are for is picked by place in
 * the staff list, so the file names nobody. Each is the first punch in
 * and the last punch out of the day, as the reader or phone logged it.
 */
interface Seed { who: "me" | "report-1" | "report-2" | "other";
  date: string; inTime: string; outTime: string }

const SEEDS: readonly Seed[] = [
  { who: "me", date: "2026-06-17", inTime: "08:00", outTime: "16:30" },
  { who: "me", date: "2026-08-25", inTime: "09:00", outTime: "14:00" },
  { who: "me", date: "2026-10-10", inTime: "08:00", outTime: "16:00" },
  { who: "report-1", date: "2026-09-12", inTime: "08:30", outTime: "16:00" },
  { who: "report-1", date: "2026-10-18", inTime: "09:00", outTime: "11:30" },
  { who: "report-2", date: "2026-08-25", inTime: "08:00", outTime: "16:00" },
  { who: "other", date: "2026-05-28", inTime: "09:00", outTime: "13:30" },
];

/** People for the seeds: the employee, two who report to the manager,
 * and one more, all on the staff list today. */
function crew(d: DemoData): Record<Seed["who"], string | null> {
  const p = d.people.personas();
  const staff = d.people.people().filter((x) => x.leftOn === null)
    .map((x) => x.id).sort();
  const reports = staff.filter((id) => id !== p.employeeId &&
    d.people.person(id)?.approverId === p.managerId);
  const other = staff.find((id) => id !== p.employeeId &&
    !reports.slice(0, 2).includes(id) && id !== p.managerId) ?? null;
  return { me: p.employeeId, "report-1": reports[0] ?? null,
    "report-2": reports[1] ?? null, other };
}

export function seedWork(d: DemoData): WorkDay[] {
  const who = crew(d);
  return SEEDS.flatMap((x): WorkDay[] => {
    const id = who[x.who];
    return id === null ? [] : [{ employeeId: id, date: x.date,
      inTime: x.inTime, outTime: x.outTime, source: "punch",
      validDays: DEFAULT_VALID_DAYS }];
  });
}

/** Every worked day: the punches, then what HR added in this visit. */
export function workOf(d: DemoData, s: DemoState): WorkDay[] {
  return [...seedWork(d), ...s.compOff.work.map((w): WorkDay => ({
    employeeId: w.employeeId, date: w.date, inTime: w.inTime,
    outTime: w.outTime, source: "record", validDays: w.validDays }))];
}

export const grantsOf = (d: DemoData, s: DemoState): Grant[] =>
  earn(workOf(d, s), d.people.holidayOn);

export function usesAll(s: DemoState): Use[] {
  return usesOf(s.compOff.requests);
}

/** The ledger of one person. */
export function ledgerFor(d: DemoData, s: DemoState, id: string): Ledger {
  return ledgerOf(grantsOf(d, s).filter((g) => g.employeeId === id),
    usesAll(s).filter((u) => u.employeeId === id), d.people.asOf);
}

/** True when `halves` can still be taken on `date` by the person. */
export function canTake(d: DemoData, s: DemoState, id: string, date: string,
  halves: number): boolean {
  return fits(grantsOf(d, s), usesAll(s), d.people.asOf, id, date, halves);
}

/** The people a role may read, who have earned something or asked. */
export function peopleFor(d: DemoData, s: DemoState): string[] {
  const seen = new Set(grantsOf(d, s).map((g) => g.employeeId));
  for (const r of s.compOff.requests) seen.add(r.employeeId);
  return visibleIds(d, s).filter((id) => seen.has(id));
}

/** Requests addressed to this person, waiting for them to sign. */
export function waitingFor(d: DemoData, s: DemoState, me: string):
  string[] {
  return s.compOff.requests.filter((r) => r.decision === null &&
    r.withdrawn === null && r.employeeId !== me && r.approverId === me)
    .map((r) => r.id);
}
