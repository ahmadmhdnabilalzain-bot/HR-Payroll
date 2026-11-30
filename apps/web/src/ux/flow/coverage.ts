import type { DemoData } from "../../demo/data/types";
import type { RequestRow } from "../../demo/time-off";

/**
 * Team cover for the leave day picker. No company rule for a minimum
 * team cover exists in the product, so a planning default stands and the
 * explain drawer says so: at least half of the team (rounded up) at
 * work on any day. It informs the person who decides; it never blocks a
 * request. Waiting requests count as off, like the team calendar.
 */
export const DEFAULT_MIN_PERCENT = 50;

/** The team: people with the same approver, still with the company. */
export function teamOf(data: DemoData, id: string): string[] {
  const me = data.people.person(id);
  if (me === null) return [id];
  const ids = data.people.people().filter((p) =>
    p.approverId === me.approverId && p.status !== "left").map((p) => p.id);
  return ids.includes(id) ? ids : [...ids, id];
}

/** People needed at work for a team of this size. */
export const needAtWork = (team: number,
  pct: number = DEFAULT_MIN_PERCENT): number => Math.ceil(team * pct / 100);

export type DayState = "rest" | "ok" | "short";

export interface DayCover {
  iso: string;
  /** Teammates (not you) booked or waiting off that day. */
  off: number;
  team: number;
  state: DayState;
}

/** Others in the team who are off on `iso`, each person once. */
export function othersOff(rows: readonly RequestRow[],
  team: readonly string[], me: string, iso: string): number {
  const set = new Set(team);
  return new Set(rows.filter((r) => r.employeeId !== me &&
    set.has(r.employeeId) && (r.state === "booked" ||
    r.state === "waiting") && r.startDate <= iso && iso <= r.endDate)
    .map((r) => r.employeeId)).size;
}

/**
 * One day's cover if `me` were off: short when fewer than the minimum
 * would be at work. A rest day (weekend or holiday) is never counted.
 */
export function coverOn(p: { rows: readonly RequestRow[];
  team: readonly string[]; me: string; iso: string;
  rest: boolean; pct?: number }): DayCover {
  const team = p.team.length;
  const off = p.rest ? 0 : othersOff(p.rows, p.team, p.me, p.iso);
  const atWork = team - off - 1;
  const state: DayState = p.rest ? "rest"
    : atWork < needAtWork(team, p.pct) ? "short" : "ok";
  return { iso: p.iso, off, team, state };
}

/** Whole days from the first to the last, as ISO dates. */
export function daysBetween(a: string, b: string): string[] {
  const out: string[] = [];
  const end = Date.parse(`${b}T00:00:00Z`);
  for (let t = Date.parse(`${a}T00:00:00Z`); t <= end && out.length < 400;
    t += 86400000) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

/** The weekend, as the team calendar draws it. */
export function isWeekend(iso: string): boolean {
  const w = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return w === 0 || w === 6;
}

/** Days in a "YYYY-MM" month. */
export function monthDays(ym: string): string[] {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  const n = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) =>
    `${ym}-${String(i + 1).padStart(2, "0")}`);
}

/** A month shifted by `by` months. */
export function shiftMonth(ym: string, by: number): string {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1)
    .padStart(2, "0")}`;
}

/** Short days chosen between `start` and `end`. */
export function shortDays(covers: readonly DayCover[]): number {
  return covers.filter((c) => c.state === "short").length;
}
