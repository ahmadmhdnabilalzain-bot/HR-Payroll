import { daysBetweenIso, isOffice, type DeskCtx, type Viewer }
  from "../ctx";
import { entriesOf, lastEntry, type DeskSlice } from "../log";
import { IDEA } from "./id";
import type { BuildingPort, Zone, ZoneDay } from "./port";

export { IDEA };

/** Aggregate counts and kWh only, but a company's own building: the
 * office seats open it; IT and read-only seats do not. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly && isOffice(v);

/** The weeks read: the days after today minus this many, up to today. */
export const WINDOW_DAYS = 28;

/** A weekday needs at least this many days of data to be judged. */
export const MIN_DAYS = 2;

/** The starting "used under" setting, percent of the zone's seats. */
export const DEFAULT_PCT = 30;
export const MIN_PCT = 5;
export const MAX_PCT = 90;

export const clampPct = (n: number): number => Number.isFinite(n)
  ? Math.min(MAX_PCT, Math.max(MIN_PCT, Math.round(n))) : DEFAULT_PCT;

/** 1 = Monday ... 5 = Friday, 0 = Sunday, 6 = Saturday. */
export const weekdayOf = (iso: string): number =>
  new Date(`${iso}T00:00:00Z`).getUTCDay();

export function settingOf(s: DeskSlice): { pct: number; entered: boolean } {
  const e = entriesOf(s, IDEA, "bld-setting").at(-1);
  return e === undefined ? { pct: DEFAULT_PCT, entered: false }
    : { pct: clampPct(Number(e.data["pct"])), entered: true };
}

/** A tenth, written from whole numbers: 123 reads "12.3". */
export const tenths = (n: number): string =>
  `${String(Math.trunc(n / 10))}.${String(Math.abs(n % 10))}`;

export interface WeekdayRow {
  wd: number;
  days: number;
  sumPeak: number;
  /** Mean peak as a whole percent of the zone's seats. */
  pct: number;
  under: boolean;
}

export type ProposalState = "to-look-at" | "booked" | "left";

export interface ZoneRow {
  zone: Zone;
  days: number;
  sumAverage: number;
  /** Mean of the daily averages, in tenths of a person. */
  avgTenths: number;
  peak: number;
  peakDay: string;
  kwh: number;
  /** kWh / sum of daily averages, in tenths; null with no one there. */
  perOccTenths: number | null;
  weekdays: WeekdayRow[];
  /** Weekdays (1..5) judged under the setting. */
  under: number[];
  state: ProposalState | null;
  taskId: string | null;
}

export interface Picture {
  adapterId: string;
  demo: boolean;
  setting: number;
  entered: boolean;
  days: number;
  totalKwh: number;
  rows: ZoneRow[];
}

const inWindow = (d: ZoneDay, asOf: string): boolean =>
  d.day <= asOf && daysBetweenIso(d.day, asOf) < WINDOW_DAYS;

/**
 * Per zone over the last four weeks: the mean of the daily averages,
 * the highest peak, the energy and the energy per occupant-day, and a
 * proposal where a weekday's mean peak is under the company's setting
 * (percent of the zone's seats). Counts and kWh only; no person is in
 * the data. A proposal is booked as a task or left; nothing is closed.
 */
export function picture(c: DeskCtx, s: DeskSlice, port: BuildingPort)
  : Picture {
  const { pct, entered } = settingOf(s);
  const all = port.days().filter((d) => inWindow(d, c.asOf));
  const rows = port.zones().map((zone): ZoneRow => {
    const mine = all.filter((d) => d.zone === zone.id);
    const sumAverage = mine.reduce((n, d) => n + d.average, 0);
    const kwh = mine.reduce((n, d) => n + d.kwh, 0);
    const top = mine.reduce<ZoneDay | null>((m, d) =>
      m === null || d.peak > m.peak ? d : m, null);
    const weekdays = [1, 2, 3, 4, 5].map((wd): WeekdayRow => {
      const ds = mine.filter((d) => weekdayOf(d.day) === wd);
      const sumPeak = ds.reduce((n, d) => n + d.peak, 0);
      const base = zone.capacity * ds.length;
      return { wd, days: ds.length, sumPeak,
        pct: base === 0 ? 0 : Math.round(sumPeak * 100 / base),
        under: ds.length >= MIN_DAYS && sumPeak * 100 < pct * base };
    });
    const under = weekdays.filter((w) => w.under).map((w) => w.wd);
    const book = lastEntry(s, IDEA, "bld-book", zone.id);
    const left = lastEntry(s, IDEA, "bld-skip", zone.id);
    const state: ProposalState | null = under.length === 0 ? null
      : (book?.seq ?? 0) > (left?.seq ?? 0) ? "booked"
        : left !== null ? "left" : "to-look-at";
    return { zone, days: mine.length, sumAverage,
      avgTenths: mine.length === 0 ? 0
        : Math.round(sumAverage * 10 / mine.length),
      peak: top?.peak ?? 0, peakDay: top?.day ?? "", kwh,
      perOccTenths: sumAverage === 0 ? null
        : Math.round(kwh * 10 / sumAverage),
      weekdays, under, state,
      taskId: state === "booked" && book !== null
        ? String(book.data["taskId"] ?? "") || null : null };
  });
  return { adapterId: port.adapter.id, demo: port.adapter.demo,
    setting: pct, entered,
    days: new Set(all.map((d) => d.day)).size,
    totalKwh: rows.reduce((n, r) => n + r.kwh, 0), rows };
}

export const toLookAt = (p: Picture): ZoneRow[] =>
  p.rows.filter((r) => r.state === "to-look-at");

/** The task a person books for a quiet zone. No person is in it. */
export function closeTask(r: ZoneRow, setting: number, today: string,
  say: (k: string, v?: Record<string, string | number>) => string)
  : { title: string; dueDate: string; note: string } {
  const days = r.under.map((wd) => say(`bld.wd.${String(wd)}`))
    .join(say("bld.sep"));
  return { title: say("bld.taskTitle", { zone: r.zone.label, days }),
    dueDate: today,
    note: say("bld.taskNote", { zone: r.zone.label, days,
      pct: setting }) };
}
