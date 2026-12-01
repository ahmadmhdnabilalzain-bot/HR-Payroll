import { use, useMemo } from "react";
import { loadTimeSource, peekTime } from "../demo/data/time-load";
import type { DemoData } from "../demo/data/types";
import type { Person } from "../demo/data/people-types";
import type { TimeData } from "../demo/data/time-types";
import { useDemo, type DemoState, type Role } from "../demo/state";
import { personFor, requestRows } from "../demo/time-off";
import { seatOf, type GrantId } from "../nav/seats";
import { tasksOf, type TaskView } from "../ops/model";

/**
 * Who is looking, and everything the desk's models read, gathered once:
 * the app's own records (people, tasks, booked leave) and nothing from
 * outside. Pure given the data, the state and the Time data, so a unit
 * test reads the same picture the screens show.
 */
export interface Viewer {
  role: Role;
  me: string;
  readOnly: boolean;
  grants: readonly GrantId[];
  /** Direct reports of the viewer (a manager's team). */
  reports: ReadonlySet<string>;
  /** True for a support sign-in. It is given the role "hr" to open
   * the shell, so a rule that reads only the role would admit it:
   * pages that name people check this flag as well. */
  support?: boolean;
}

export const isOffice = (v: Viewer): boolean =>
  v.role === "hr" || v.role === "gm";

export function viewerOf(d: DemoData, s: Pick<DemoState, "role" |
  "readOnly" | "seatGrants" | "meId"> & { supportId?: string | null }):
  Viewer {
  const me = s.meId ?? personFor(d, s.role);
  const support = typeof s.supportId === "string" && s.supportId !== "";
  return { role: s.role, me, readOnly: s.readOnly,
    ...(support ? { support: true } : {}),
    grants: seatOf({ role: s.role, seatGrants: s.seatGrants,
      readOnly: s.readOnly }).grants,
    reports: new Set(d.people.people().filter((p) => p.approverId === me)
      .map((p) => p.id)) };
}

export interface Leave { employeeId: string; startDate: string;
  endDate: string }

export interface DeskCtx {
  d: DemoData;
  s: DemoState;
  asOf: string;
  viewer: Viewer;
  /** Everyone not left, in roster order. */
  staff: readonly Person[];
  /** Everyone, left or not. */
  everyone: readonly Person[];
  /** Open and done tasks; empty until the Time data has loaded. */
  tasks: readonly TaskView[];
  /** Booked leave, every span. */
  leave: readonly Leave[];
  /** Leave asked for and not yet decided. */
  waiting: readonly Leave[];
  name(id: string): string;
  person(id: string): Person | undefined;
}

function leaveOf(d: DemoData, s: DemoState)
  : { leave: Leave[]; waiting: Leave[] } {
  const rows = requestRows(d, s);
  const of = (state: string): Leave[] => rows.filter((r) =>
    r.state === state).map((r) => ({ employeeId: r.employeeId,
    startDate: r.startDate, endDate: r.endDate }));
  return { leave: of("booked"), waiting: of("waiting") };
}

export function ctxOf(d: DemoData, s: DemoState, t: TimeData | null)
  : DeskCtx {
  const all = d.people.people();
  const byId = new Map(all.map((p) => [p.id, p]));
  return { d, s, asOf: d.people.asOf, viewer: viewerOf(d, s),
    staff: all.filter((p) => p.status !== "left"), everyone: all,
    tasks: t === null ? [] : tasksOf(t, s),
    ...leaveOf(d, s),
    name: (id) => byId.get(id)?.name.en ?? id,
    person: (id) => byId.get(id) };
}

/** The desk's picture for the signed-in person (suspends for tasks). */
export function useDesk(): DeskCtx {
  const { data, state } = useDemo();
  const t = use(loadTimeSource()).data;
  return useMemo(() => ctxOf(data, state, t), [data, state, t]);
}

/** The same picture without waiting for the Time data (no tasks). */
export function useDeskLite(): DeskCtx {
  const { data, state } = useDemo();
  const t = peekTime();
  return useMemo(() => ctxOf(data, state, t), [data, state, t]);
}

/** The person who gets a task for finance: the finance department's
 * manager when the staff list has one, else the fallback. */
export function financeOf(c: DeskCtx, fallback: string): string {
  const own = c.staff.find((p) => /finance/i.test(p.department.en) &&
    /manager|head|director/i.test(p.role.en));
  return own?.id ?? fallback;
}

/** Add days to an ISO date (UTC, no clock). */
export function addDaysIso(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const daysBetweenIso = (a: string, b: string): number =>
  Math.round((Date.parse(`${b}T00:00:00Z`) -
    Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
