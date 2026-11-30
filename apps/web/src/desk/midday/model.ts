import { daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";
import { entriesOf, type DeskEntry, type DeskSlice } from "../log";
import { buildView, cellFor } from "../../shifts/model";
import { IDEA } from "./id";
import type { HeatReading, WeatherPort } from "./port";
import { DEMO_SETTING } from "./seed";

export { IDEA };

/** The page names people (who was scheduled), so it is for the office
 * seats only: HR and the General manager. IT and read-only seats see
 * nothing here. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/** The longest window the page reads at once (days). */
export const MAX_WINDOW_DAYS = 120;

export interface Setting {
  from: string;
  to: string;
  /** "HH:MM". */
  start: string;
  end: string;
  /** Heat index at or above which a day is listed. */
  heat: number;
  /** Roster role keys the company counts as outdoor work. */
  roles: string[];
  /** True while no one has entered the company's own setting. */
  demo: boolean;
}

export const STEP_KINDS = ["midday-break", "midday-moved",
  "midday-none"] as const;
export type StepKind = (typeof STEP_KINDS)[number];

/** The setting in force: the latest entry, else the demo's own. */
export function settingOf(s: DeskSlice): Setting {
  const e = entriesOf(s, IDEA, "midday-set").at(-1);
  if (e === undefined) return { ...DEMO_SETTING,
    roles: [...DEMO_SETTING.roles], demo: true };
  const d = e.data;
  return { from: String(d["from"] ?? ""), to: String(d["to"] ?? ""),
    start: String(d["start"] ?? ""), end: String(d["end"] ?? ""),
    heat: Number(d["heat"] ?? 0),
    roles: String(d["roles"] ?? "").split(",").filter((x) => x !== ""),
    demo: false };
}

const isoOk = (x: string): boolean => /^\d{4}-\d{2}-\d{2}$/.test(x) &&
  !Number.isNaN(Date.parse(`${x}T00:00:00Z`));

/** Minutes after midnight for "HH:MM", or null. */
export function minutesOf(hm: string): number | null {
  const m = /^(\d{2}):(\d{2})$/.exec(hm);
  if (m === null) return null;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  return h > 23 || mi > 59 ? null : h * 60 + mi;
}

export const hmOf = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:` +
  String(m % 60).padStart(2, "0");

export type Problem = "dates" | "order" | "long" | "hours" | "heat" | "roles";

/** Why a setting cannot be saved, or null. */
export function problemOf(x: Setting): Problem | null {
  if (!isoOk(x.from) || !isoOk(x.to)) return "dates";
  if (x.to < x.from) return "order";
  if (daysBetweenIso(x.from, x.to) + 1 > MAX_WINDOW_DAYS) return "long";
  const a = minutesOf(x.start);
  const b = minutesOf(x.end);
  if (a === null || b === null || b <= a) return "hours";
  if (!Number.isInteger(x.heat) || x.heat < 20 || x.heat > 70) return "heat";
  if (x.roles.length === 0) return "roles";
  return null;
}

export interface ShiftHit {
  personId: string;
  name: string;
  shiftId: string;
  label: string;
  /** The shift's own clock parts, "08:00 to 17:00". */
  hours: string;
  /** Minutes of the shift that fall inside the break window. */
  inside: number;
}

export interface Day {
  day: string;
  heat: number;
  /** False when the roster does not reach this day. */
  rosterRead: boolean;
  shifts: ShiftHit[];
  step: DeskEntry | null;
}

export interface Picture {
  setting: Setting;
  problem: Problem | null;
  adapter: WeatherPort["info"];
  /** Days in the window the weather port gave a reading for. */
  read: number;
  /** Days at or over the threshold, in date order. */
  days: Day[];
  /** Outdoor-role people on the roster, as the company set it. */
  outdoor: number;
  shiftTotal: number;
  withStep: number;
}

const partsText = (p: readonly { start: number; end: number }[]): string =>
  p.map((x) => `${hmOf(x.start)} to ${hmOf(x.end)}`).join(", ");

/** Minutes of a shift's parts inside [a, b). */
export const insideOf = (parts: readonly { start: number; end: number }[],
  a: number, b: number): number => parts.reduce((n, p) =>
  n + Math.max(0, Math.min(p.end, b) - Math.max(p.start, a)), 0);

const stepOf = (s: DeskSlice, day: string): DeskEntry | null =>
  entriesOf(s, IDEA).filter((e) => e.ref === day &&
    (STEP_KINDS as readonly string[]).includes(e.kind)).at(-1) ?? null;

/** The page's picture for one setting and one weather port. Pure: the
 * port's readings are an argument, the clock is `c.asOf`. */
export function picture(c: DeskCtx, s: DeskSlice, port: WeatherPort,
  setting: Setting = settingOf(s)): Picture {
  const problem = problemOf(setting);
  const base = { setting, problem, adapter: port.info };
  if (problem !== null) return { ...base, read: 0, days: [], outdoor: 0,
    shiftTotal: 0, withStep: 0 };
  const a = minutesOf(setting.start)!;
  const b = minutesOf(setting.end)!;
  const readings: readonly HeatReading[] = port.readings(setting.from,
    setting.to);
  const view = buildView(c.d, c.s.shifts);
  const people = c.d.shifts.people.filter((p) =>
    setting.roles.includes(p.role));
  const defs = new Map(c.d.shifts.shifts.map((x) => [x.id, x]));
  const reach = new Set(view.dates);
  const days: Day[] = readings.filter((r) => r.heatIndex >= setting.heat)
    .map((r) => {
      const shifts: ShiftHit[] = [];
      if (reach.has(r.day)) for (const p of people) {
        const cell = cellFor(view, p.id, r.day);
        if (cell === undefined || cell.kind !== "shift" || cell.onLeave ||
          cell.shiftId === null) continue;
        const def = defs.get(cell.shiftId);
        if (def === undefined) continue;
        const inside = insideOf(def.parts, a, b);
        if (inside > 0) shifts.push({ personId: p.id, name: p.name,
          shiftId: def.id, label: def.label, hours: partsText(def.parts),
          inside });
      }
      return { day: r.day, heat: r.heatIndex, rosterRead: reach.has(r.day),
        shifts, step: stepOf(s, r.day) };
    });
  return { ...base, read: readings.length, days, outdoor: people.length,
    shiftTotal: days.reduce((n, d) => n + d.shifts.length, 0),
    withStep: days.filter((d) => d.step !== null).length };
}

export const dayOf = (p: Picture, day: string): Day | undefined =>
  p.days.find((d) => d.day === day);

/** The arithmetic behind "days at or over the threshold", line by line:
 * each day's reading against the setting. Data only; the page words it. */
export const overLines = (p: Picture): { day: string; heat: number }[] =>
  p.days.map((d) => ({ day: d.day, heat: d.heat }));
