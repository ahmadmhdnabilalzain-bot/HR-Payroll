import { addDaysIso, daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";
import { entriesOf, type DeskSlice } from "../log";
import { IDEA } from "./id";
import { DEMO_SETTING, SEED_TRIPS } from "./seed";

export { IDEA };

/** The page names people and their time away, so IT and read-only seats
 * see nothing. Everyone else sees their own trips; HR and the General
 * manager see everyone's. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly &&
  v.role !== "it";

export interface Setting {
  /** Days away the company's own limit allows. */
  limit: number;
  /** Alert when this many days (or fewer) are left; largest first. */
  steps: number[];
  /** Days looked back from today. */
  look: number;
  /** Count the leaving day and the return day both. */
  edges: boolean;
  demo: boolean;
}

/** The setting in force: the latest entry, else the demo's own. */
export function settingOf(s: DeskSlice): Setting {
  const e = entriesOf(s, IDEA, "res-set").at(-1);
  if (e === undefined) return { ...DEMO_SETTING,
    steps: [...DEMO_SETTING.steps], demo: true };
  return { limit: Number(e.data["limit"] ?? 0),
    steps: stepsOf(String(e.data["steps"] ?? "")),
    look: Number(e.data["look"] ?? 0), edges: e.data["edges"] === true,
    demo: false };
}

/** "90, 60, 30" into whole numbers, largest first, no repeats. */
export const stepsOf = (text: string): number[] =>
  [...new Set(text.split(/[\s,]+/).filter((x) => x !== "")
    .map(Number))].filter((n) => Number.isInteger(n) && n > 0)
    .sort((a, b) => b - a);

export type Problem = "limit" | "steps" | "look";

export function problemOf(x: Setting): Problem | null {
  if (!Number.isInteger(x.limit) || x.limit < 1 || x.limit > 3650) {
    return "limit";
  }
  if (x.steps.length === 0 || x.steps.some((n) => n >= x.limit)) {
    return "steps";
  }
  if (!Number.isInteger(x.look) || x.look < 30 || x.look > 3650) {
    return "look";
  }
  return null;
}

export interface Trip {
  ref: string;
  personId: string;
  from: string;
  /** ISO return day, or null while the person is still away. */
  to: string | null;
  /** True for a sample trip of the demo. */
  seed: boolean;
}

const isoOk = (x: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  !Number.isNaN(Date.parse(`${x}T00:00:00Z`));

/** The trips people declared, plus the demo's samples, with the return
 * days people recorded. A person is only ever read from the staff list. */
export function tripsOf(c: DeskCtx, s: DeskSlice): Trip[] {
  const back = new Map(entriesOf(s, IDEA, "trip-return").map((e) =>
    [e.ref, String(e.data["back"] ?? "")]));
  const list: Trip[] = [
    ...SEED_TRIPS.map((t) => ({ ...t, seed: true })),
    ...entriesOf(s, IDEA, "trip-declare").map((e) => ({ ref: e.ref,
      personId: String(e.data["person"] ?? e.by),
      from: String(e.data["from"] ?? ""),
      to: String(e.data["to"] ?? "") === "" ? null
        : String(e.data["to"]), seed: false }))];
  return list.filter((t) => c.person(t.personId) !== undefined &&
    isoOk(t.from)).map((t) => {
    const r = back.get(t.ref);
    return r !== undefined && r !== "" && t.to === null
      ? { ...t, to: r } : t;
  });
}

/** The first and last day a trip counts as away, or null when it counts
 * for none. The leaving day counts; the return day counts only when the
 * company's setting says so. A trip still away counts to today. */
export function spanOf(t: Trip, x: Setting, asOf: string)
  : { first: string; last: string } | null {
  const last = t.to === null ? asOf
    : x.edges ? t.to : addDaysIso(t.to, -1);
  return last < t.from ? null : { first: t.from, last };
}

/** Days of a trip inside the look-back window, which ends today. */
export function daysOf(t: Trip, x: Setting, asOf: string): number {
  const sp = spanOf(t, x, asOf);
  if (sp === null) return 0;
  const lo = [sp.first, addDaysIso(asOf, -(x.look - 1))].sort().at(-1)!;
  const hi = [sp.last, asOf].sort()[0]!;
  return hi < lo ? 0 : daysBetweenIso(lo, hi) + 1;
}

export type Level = "over" | "near" | "clear";

export interface Row {
  personId: string;
  trips: Trip[];
  /** Days away inside the look-back window. */
  away: number;
  /** Limit less days away; below zero when over. */
  left: number;
  level: Level;
  /** The alert step reached (the smallest one at or above `left`). */
  step: number | null;
  /** On a trip that has not ended today. */
  onTrip: boolean;
}

export interface Picture {
  setting: Setting;
  problem: Problem | null;
  rows: Row[];
  trips: number;
  alerts: number;
  over: number;
}

export function levelOf(left: number, steps: readonly number[])
  : { level: Level; step: number | null } {
  if (left <= 0) return { level: "over", step: null };
  const hit = steps.filter((n) => left <= n).sort((a, b) => a - b)[0];
  return hit === undefined ? { level: "clear", step: null }
    : { level: "near", step: hit };
}

/** Everyone's picture; `visible` cuts it to what a seat may see. */
export function picture(c: DeskCtx, s: DeskSlice,
  x: Setting = settingOf(s)): Picture {
  const trips = tripsOf(c, s);
  const ids = [...new Set(trips.map((t) => t.personId))];
  const rows = ids.map((id): Row => {
    const mine = trips.filter((t) => t.personId === id)
      .sort((a, b) => a.from.localeCompare(b.from));
    const away = mine.reduce((n, t) => n + daysOf(t, x, c.asOf), 0);
    const left = x.limit - away;
    return { personId: id, trips: mine, away, left,
      ...levelOf(left, x.steps),
      onTrip: mine.some((t) => t.from <= c.asOf &&
        (t.to === null || t.to > c.asOf)) };
  }).sort((a, b) => a.left - b.left);
  return { setting: x, problem: problemOf(x), rows, trips: trips.length,
    alerts: rows.filter((r) => r.level !== "clear").length,
    over: rows.filter((r) => r.level === "over").length };
}

/** What a seat sees: HR and the General manager everyone, others only
 * their own trips. */
export function visible(p: Picture, v: Viewer): Picture {
  if (isOffice(v)) return p;
  const rows = p.rows.filter((r) => r.personId === v.me);
  return { ...p, rows, trips: rows.reduce((n, r) => n + r.trips.length, 0),
    alerts: rows.filter((r) => r.level !== "clear").length,
    over: rows.filter((r) => r.level === "over").length };
}

export type DeclareProblem = "dates" | "order" | "twice";

/** Why a declared trip cannot be saved, or null. */
export function declareProblem(from: string, to: string, away: boolean,
  me: string, have: readonly Trip[], x: Setting): DeclareProblem | null {
  if (!isoOk(from) || (!away && !isoOk(to))) return "dates";
  if (!away && (x.edges ? to < from : to <= from)) return "order";
  if (have.some((t) => t.personId === me && t.from === from)) {
    return "twice";
  }
  return null;
}

export const tripRef = (me: string, from: string): string =>
  `${me}.${from}`;
