import { calOf, clocksOf } from "./sla";
import { DAY, dayOf, isoOfDay, workedBetween } from "./clock";
import type { DeskSettings, Kind, Priority, Ticket, World } from "./model";
import { PRIORITIES } from "./model";
import { isOpen, policyOf } from "./world";
import { toCsv } from "../lib/csv";

/**
 * The report maths: pure functions over a World, the settings and the
 * demo's `now`. Every figure comes with the ticket ids behind it, so
 * the explain drawer lists exactly what was counted. No React, no real
 * clock.
 */
export type KindFilter = "all" | Kind;

export interface Filter {
  /** A queue id, or "" for every queue. */
  queue: string;
  kind: KindFilter;
  /** The seat's own view (desk.sees); left out, every ticket. */
  sees?: (t: Ticket) => boolean;
}

export const REPORT_IDS = ["backlog", "sla", "first-response",
  "satisfaction", "workload"] as const;
export type ReportId = (typeof REPORT_IDS)[number];

export const ALL: Filter = { queue: "", kind: "all" };

/** The tickets a filter lets through. */
export function scope(w: World, f: Filter = ALL): Ticket[] {
  return w.tickets.filter((t) => (f.queue === "" || t.queueId === f.queue)
    && (f.kind === "all" || t.kind === f.kind) &&
    (f.sees === undefined || f.sees(t)));
}

const ids = (ts: Ticket[]): string[] => ts.map((t) => t.id);

/** A whole-number percent; null when there is nothing to measure. */
export const pct = (n: number, d: number): number | null =>
  d === 0 ? null : Math.round((n * 100) / d);

const mean = (xs: number[]): number | null => xs.length === 0 ? null
  : Math.round(xs.reduce((a, b) => a + b, 0) / xs.length);

export function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const a = [...xs].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 === 1 ? a[m]! : Math.round((a[m - 1]! + a[m]!) / 2);
}

/* ---------------------------------------------------------- backlog */

export const BUCKETS = [[0, 1], [2, 3], [4, 7], [8, Infinity]] as const;

export const bucketOf = (ageDays: number): number =>
  BUCKETS.findIndex(([lo, hi]) => ageDays >= lo && ageDays <= hi);

export interface BacklogRow { queueId: string; ids: string[];
  buckets: string[][] }
export interface FlowDay { day: string; created: string[];
  resolved: string[] }
export interface Backlog { ids: string[]; buckets: string[][];
  rows: BacklogRow[]; days: FlowDay[] }

export function backlog(w: World, f: Filter, now: number): Backlog {
  const all = scope(w, f);
  const open = all.filter(isOpen);
  const age = (t: Ticket): number => bucketOf(Math.max(0,
    Math.floor((now - t.createdAt) / DAY)));
  const part = (ts: Ticket[]): string[][] => BUCKETS.map((_, i) =>
    ids(ts.filter((t) => age(t) === i)));
  const rows = w.queues.map((q) => {
    const ts = open.filter((t) => t.queueId === q.id);
    return { queueId: q.id, ids: ids(ts), buckets: part(ts) };
  }).filter((r) => r.ids.length > 0);
  const today = Math.floor(now / DAY);
  const days: FlowDay[] = [];
  for (let n = today - 13; n <= today; n += 1) {
    const day = isoOfDay(n);
    days.push({ day,
      created: ids(all.filter((t) => dayOf(t.createdAt) === day)),
      resolved: ids(all.filter((t) => t.resolvedAt !== null &&
        dayOf(t.resolvedAt) === day)) });
  }
  return { ids: ids(open), buckets: part(open), rows, days };
}

/* -------------------------------------------------------------- sla */

export interface Pair { met: string[]; all: string[] }
export interface SlaRow { key: string; first: Pair; resolve: Pair }

/** Met, not met or left out (still running inside its limit). */
function judge(t: Ticket, w: World, set: DeskSettings, now: number):
  { first: boolean | null; resolve: boolean | null } {
  const c = clocksOf(t, policyOf(w, t), set, now);
  const one = (s: string): boolean | null => s === "met" ? true
    : s === "late" || s === "breached" ? false : null;
  return { first: one(c.first.state), resolve: one(c.resolve.state) };
}

export function slaMet(w: World, f: Filter, set: DeskSettings,
  now: number): { total: SlaRow; byQueue: SlaRow[];
  byPriority: SlaRow[] } {
  const all = scope(w, f);
  const j = new Map(all.map((t) => [t.id, judge(t, w, set, now)]));
  const row = (key: string, ts: Ticket[]): SlaRow => {
    const pair = (k: "first" | "resolve"): Pair => {
      const m = ts.filter((t) => j.get(t.id)![k] !== null);
      return { all: ids(m), met: ids(m.filter((t) =>
        j.get(t.id)![k] === true)) };
    };
    return { key, first: pair("first"), resolve: pair("resolve") };
  };
  return { total: row("", all),
    byQueue: w.queues.map((q) => row(q.id, all.filter((t) =>
      t.queueId === q.id))).filter((r) => r.first.all.length +
      r.resolve.all.length > 0),
    byPriority: PRIORITIES.map((p) => row(p, all.filter((t) =>
      t.priority === p))).filter((r) => r.first.all.length +
      r.resolve.all.length > 0) };
}

/* --------------------------------------------------- first response */

export interface FrRow { key: string; ids: string[]; avg: number | null;
  median: number | null }

/** Working minutes to the first answer, on the ticket's own calendar. */
export const firstMinutes = (t: Ticket, w: World, set: DeskSettings):
  number => t.firstResponseAt === null ? 0 : workedBetween(t.createdAt,
  t.firstResponseAt, calOf(policyOf(w, t), set));

export function firstResponse(w: World, f: Filter, set: DeskSettings):
  { total: FrRow; byQueue: FrRow[]; byPriority: FrRow[] } {
  const all = scope(w, f).filter((t) => t.firstResponseAt !== null);
  const row = (key: string, ts: Ticket[]): FrRow => {
    const m = ts.map((t) => firstMinutes(t, w, set));
    return { key, ids: ids(ts), avg: mean(m), median: median(m) };
  };
  return { total: row("", all),
    byQueue: w.queues.map((q) => row(q.id, all.filter((t) =>
      t.queueId === q.id))).filter((r) => r.ids.length > 0),
    byPriority: PRIORITIES.map((p: Priority) => row(p, all.filter((t) =>
      t.priority === p))).filter((r) => r.ids.length > 0) };
}

/* ---------------------------------------------------- satisfaction */

export interface Satisfaction { asked: string[]; answered: string[];
  /** Average score to one decimal, as tenths (43 is 4.3). */
  avgTenths: number | null; dist: string[][]; low: string[] }

export function satisfaction(w: World, f: Filter): Satisfaction {
  const asked = scope(w, f).filter((t) => t.survey !== null);
  const score = (t: Ticket): number => t.survey?.score ?? 0;
  const got = asked.filter((t) => typeof t.survey?.score === "number");
  const sum = got.reduce((a, t) => a + score(t), 0);
  return { asked: ids(asked), answered: ids(got),
    avgTenths: got.length === 0 ? null
      : Math.round((sum * 10) / got.length),
    dist: [1, 2, 3, 4, 5].map((n) => ids(got.filter((t) =>
      score(t) === n))),
    low: ids(got.filter((t) => score(t) <= 2)) };
}

/** 43 as "4.3". */
export const tenths = (n: number): string =>
  `${String(Math.floor(n / 10))}.${String(n % 10)}`;

/* --------------------------------------------------------- workload */

export interface WorkRow { person: string; open: string[];
  week: string[]; avgFirst: number | null; firstIds: string[] }

export function workload(w: World, f: Filter, set: DeskSettings,
  now: number): WorkRow[] {
  const all = scope(w, f);
  const people = new Set<string>();
  for (const t of all) if (t.assignee !== null) people.add(t.assignee);
  for (const q of w.queues) {
    if (all.some((t) => t.queueId === q.id)) q.members.forEach((m) =>
      people.add(m));
  }
  const who = ["", ...[...people].sort()];
  return who.map((p) => {
    const mine = all.filter((t) => (t.assignee ?? "") === p);
    const fr = mine.filter((t) => t.firstResponseAt !== null);
    return { person: p, open: ids(mine.filter(isOpen)),
      week: ids(mine.filter((t) => t.resolvedAt !== null &&
        t.resolvedAt <= now && t.resolvedAt > now - 7 * DAY)),
      avgFirst: mean(fr.map((t) => firstMinutes(t, w, set))),
      firstIds: ids(fr) };
  }).filter((r) => r.person !== "" || r.open.length > 0);
}

/* -------------------------------------------------------------- csv */

/** The CSV text of a table: header line, then one line per row. */
export const tableCsv = (columns: string[], rows: (string | number)[][]):
  string => toCsv([columns, ...rows]);

/** Several tables in one file: a title line, the header, the rows, and
 * a blank line between tables. */
export function tablesCsv(tables: readonly { title: string;
  columns: string[]; rows: (string | number)[][] }[]): string {
  return toCsv(tables.flatMap((t, i) => [...(i === 0 ? [] : [[""]]),
    [t.title], t.columns, ...t.rows]));
}

