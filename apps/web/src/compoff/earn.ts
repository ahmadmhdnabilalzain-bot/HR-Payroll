import { addDays, daysBetween, toDayNumber } from "@payroll/engine";

/**
 * Compensatory off (comp-off), worked out from the day's punches and
 * the calendar. Working a public holiday or a rest day (Saturday or
 * Sunday here) earns time off: half a day for 4 hours at work, a whole
 * day for 7 hours or more, counted from the first punch in to the last
 * punch out. A grant can be taken until its expiry date; a day not
 * taken by then lapses. Everything is counted in halves of a day so no
 * fraction is ever added up. Pure: no clock, no state, no pay. The
 * company's own rule decides the numbers; this is not a statement of
 * what the law requires.
 */
export const HALF_FROM = 240;
export const FULL_FROM = 420;
export const DEFAULT_VALID_DAYS = 90;
/** A grant with this few days left is "expiring". */
export const SOON_DAYS = 30;

export type DayKind = "holiday" | "rest";

export interface WorkDay {
  employeeId: string;
  date: string;
  /** "HH:MM", the first punch in and the last punch out. */
  inTime: string;
  outTime: string;
  source: "punch" | "record";
  /** Days from the day worked until the grant lapses, as the rule stood
   * when it was recorded. */
  validDays: number;
}

export interface Grant {
  id: string;
  employeeId: string;
  workedOn: string;
  kind: DayKind;
  /** The holiday's name, or "" on a rest day. */
  label: string;
  minutes: number;
  halves: number;
  /** The last day it can be taken. */
  expiresOn: string;
}

export interface Use {
  id: string;
  employeeId: string;
  date: string;
  halves: number;
  /** Signed off, or still waiting (it holds the days meanwhile). */
  state: "signed" | "waiting";
}

export type GrantState = "available" | "expiring" | "used" | "lapsed";

export interface GrantRow extends Grant {
  taken: number;
  held: number;
  lapsed: number;
  left: number;
  state: GrantState;
  daysLeft: number;
}

export interface Ledger {
  rows: GrantRow[];
  /** Halves taken (signed off), held (waiting), left to ask for, lapsed. */
  taken: number;
  held: number;
  left: number;
  lapsed: number;
  earned: number;
  /** Uses that no grant could cover (never expected). */
  short: string[];
}

const dow = (iso: string): number => (((toDayNumber(iso) + 4) % 7) + 7) % 7;

/** The minutes between two "HH:MM" times, 0 when out is not after in. */
export function minutesOf(inTime: string, outTime: string): number {
  const m = (t: string): number => {
    const [h, n] = t.split(":").map(Number);
    return (h ?? 0) * 60 + (n ?? 0);
  };
  return Math.max(0, m(outTime) - m(inTime));
}

export const halvesFor = (minutes: number): number =>
  minutes >= FULL_FROM ? 2 : minutes >= HALF_FROM ? 1 : 0;

/** The kind of a date: holiday first, then rest day, else a work day. */
export function kindOf(date: string, holiday: string | null): DayKind | null {
  if (holiday !== null) return "holiday";
  return dow(date) === 0 || dow(date) === 6 ? "rest" : null;
}

/** One grant for each worked day that earns something. */
export function earn(work: readonly WorkDay[], holidayOn:
  (iso: string) => string | null): Grant[] {
  const out: Grant[] = [];
  const seen = new Set<string>();
  for (const w of [...work].sort((a, b) => a.date.localeCompare(b.date) ||
    a.employeeId.localeCompare(b.employeeId))) {
    const key = `${w.employeeId}|${w.date}`;
    const holiday = holidayOn(w.date);
    const kind = kindOf(w.date, holiday);
    const minutes = minutesOf(w.inTime, w.outTime);
    const halves = halvesFor(minutes);
    if (seen.has(key) || kind === null || halves === 0) continue;
    seen.add(key);
    out.push({ id: `cg-${w.employeeId}-${w.date}`, employeeId: w.employeeId,
      workedOn: w.date, kind, label: holiday ?? "", minutes, halves,
      expiresOn: addDays(w.date, w.validDays) });
  }
  return out;
}

/**
 * The ledger of one person (or all): uses are taken from the grant that
 * expires first, and only from a grant that was earned by the day and
 * has not expired on it. What is left after a grant's expiry lapses.
 */
export function ledgerOf(grants: readonly Grant[], uses: readonly Use[],
  asOf: string): Ledger {
  const rows: GrantRow[] = grants.map((g) => ({ ...g, taken: 0, held: 0,
    lapsed: 0, left: 0, state: "available", daysLeft: 0 }));
  const short: string[] = [];
  const order = [...uses].sort((a, b) =>
    (a.state === b.state ? 0 : a.state === "signed" ? -1 : 1) ||
    a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  for (const u of order) {
    let need = u.halves;
    const fit = rows.filter((r) => r.employeeId === u.employeeId &&
      r.workedOn <= u.date && u.date <= r.expiresOn)
      .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn) ||
        a.workedOn.localeCompare(b.workedOn));
    for (const r of fit) {
      const free = r.halves - r.taken - r.held;
      const take = Math.min(free, need);
      if (take <= 0) continue;
      if (u.state === "signed") r.taken += take; else r.held += take;
      need -= take;
      if (need === 0) break;
    }
    if (need > 0) short.push(u.id);
  }
  for (const r of rows) {
    const rest = r.halves - r.taken - r.held;
    r.daysLeft = daysBetween(asOf, r.expiresOn);
    if (r.daysLeft < 0) { r.lapsed = rest; r.left = 0; }
    else r.left = rest;
    r.state = r.daysLeft < 0 && r.lapsed > 0 ? "lapsed"
      : r.left === 0 ? "used" : r.daysLeft <= SOON_DAYS ? "expiring"
        : "available";
  }
  const sum = (f: (r: GrantRow) => number): number =>
    rows.reduce((n, r) => n + f(r), 0);
  return { rows, taken: sum((r) => r.taken), held: sum((r) => r.held),
    left: sum((r) => r.left), lapsed: sum((r) => r.lapsed),
    earned: sum((r) => r.halves), short };
}

/** True when `halves` more can be taken on `date` by the person. */
export function fits(grants: readonly Grant[], uses: readonly Use[],
  asOf: string, employeeId: string, date: string, halves: number): boolean {
  const probe: Use = { id: "~probe", employeeId, date, halves,
    state: "waiting" };
  return ledgerOf(grants.filter((g) => g.employeeId === employeeId),
    [...uses.filter((u) => u.employeeId === employeeId), probe], asOf)
    .short.length === 0;
}
