/**
 * Shifts: the checks a roster gets, in plain words with the rule they
 * came from, and what a roster costs beyond salary (overtime and work
 * on rest days or holidays) worked out by the engine's day sheet and
 * payslip. No sentence here says a roster "is compliant": a check says
 * what it read and what it found.
 */
import {
  calculatePayslip,
  checkRoster,
  computeDaySheet,
  DEFAULT_PAYROLL_PACKS,
  fils,
  TIME_PACKS,
  type Fils,
  type OvertimeEntry,
  type RestDayWork,
  type RosterDayInput,
  type TimeFlag,
  type TraceLine,
  type TraceRule,
} from "@payroll/engine";
import { isWorkingDay } from "./calendar";
import { displayDate } from "./display";
import { payslipInput } from "./pay-inputs";
import { payslipWithoutPension } from "./pension";
import {
  hoursOf,
  netMinutes,
  partsFor,
  shiftDef,
  shiftSlot,
  timeParamsOn,
  type Person,
  type ShiftCell,
} from "./shifts-core";
import type { DemoEmployee } from "./types";

/** Company settings the checks read (entered by the company). */
export interface ShiftSettings {
  /** Least rest between two shifts. A company setting, not law. */
  minRestMinutes: number;
  /** The most net minutes a week; never above the pack's. */
  weeklyCapMinutes: number;
}

export const DEFAULT_SETTINGS = (date: string): ShiftSettings => ({
  minRestMinutes: 720,
  weeklyCapMinutes: timeParamsOn(date).maxNormalMinutesPerWeek.v });

export type Basis = "rule pack" | "company setting" | "person's own entry";

export interface RuleRef { id: string; note: string; status: string }

export interface ShiftWarning {
  id: string;
  employeeId: string;
  code: string;
  dates: string[];
  text: string;
  basis: Basis;
  rule: RuleRef | null;
  /** True for a company setting a request must not break. */
  hard: boolean;
}

/** The rule's id (pack and key), where it was read from, its status. */
export function ruleRef(r: TraceRule | null): RuleRef | null {
  if (r === null) return null;
  const pack = TIME_PACKS.find((p) => p.id === r.packId);
  const note = pack?.params[r.key]?.source?.note ?? "engine rule";
  return { id: `${r.packId}.${r.key}`, note, status: r.status };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** "Thu 12 November". */
export const dayWord = (iso: string): string =>
  `${DAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()]} ${displayDate(iso)}`;

const span = (d: string[]): string => d.length < 2 ? dayWord(d[0] ?? "")
  : `${dayWord(d[0]!)} to ${dayWord(d[d.length - 1]!)}`;

function say(f: TimeFlag, name: string): string {
  const n = (k: string): number => Number(f.detail[k] ?? 0);
  switch (f.code) {
    case "NO_WEEKLY_REST": return `${name} has a shift every day from ` +
      `${span(f.dates)}, with no rest day. The rule pack asks for a ` +
      "paid weekly rest of at least one day.";
    case "SHIFT_OVER_NORMAL_HOURS": return `${name}'s shift on ` +
      `${span(f.dates)} is ${hoursOf(n("netMinutes"))} of work, over ` +
      `the ${hoursOf(n("limitMinutes"))} normal limit for that day. ` +
      "The extra is overtime.";
    case "NO_BREAK_AFTER_5_HOURS": return `${name}'s shift on ` +
      `${span(f.dates)} runs ${hoursOf(n("grossMinutes"))} with a ` +
      `break of ${hoursOf(n("breakMinutes"))}. The rule pack asks for ` +
      "a break of at least an hour after 5 hours of work.";
    case "HOLIDAY_SHIFT": return `${name} is rostered on an official ` +
      `holiday, ${span(f.dates)}. The rule pack says that work is paid ` +
      "extra or given a day off.";
    case "ON_APPROVED_LEAVE": return `${name} is rostered on ` +
      `${span(f.dates)} while on booked leave.`;
    case "WEEK_OVER_48_HOURS": return `${name} is rostered ` +
      `${hoursOf(n("minutes"))} in the week of ${dayWord(f.dates[0]!)}, ` +
      "over the normal weekly hours. Time beyond it is overtime.";
    case "CONSECUTIVE_REST_DAYS_WORKED": return `${name} would work ` +
      `${n("count")} rest days in a row, ${span(f.dates)}. The rule ` +
      "pack allows at most two in a row.";
    default: return `${name}: ${f.code.toLowerCase().replace(/_/g, " ")}`;
  }
}

/** The engine's day for a cell (leave and a holiday with no shift). */
function dayOf(c: ShiftCell): RosterDayInput {
  const slot = c.kind === "shift" && c.shiftId !== null
    ? shiftSlot(shiftDef(c.shiftId), c.ramadan, c.date)
    : c.kind === "leave" || c.kind === "away" ? null : "rest";
  return { date: c.date, slot, holiday: c.holiday !== null,
    companyRestDay: c.kind === "rest", ramadan: c.ramadan,
    onApprovedLeave: c.onLeave && c.kind === "shift" };
}

const isShift = (c: ShiftCell): boolean =>
  c.kind === "shift" && c.shiftId !== null;

function restBetween(cells: ShiftCell[], p: Person, min: number):
  ShiftWarning[] {
  const out: ShiftWarning[] = [];
  cells.forEach((c, i) => {
    const next = cells[i + 1];
    if (next === undefined || !isShift(c) || !isShift(next)) return;
    const a = shiftSlot(shiftDef(c.shiftId!), c.ramadan, c.date);
    const b = shiftSlot(shiftDef(next.shiftId!), next.ramadan, next.date);
    const gap = b.start + 1440 - a.end;
    if (gap >= min) return;
    out.push({ id: `warn:${p.id}:REST_BETWEEN:${c.date}`,
      employeeId: p.id, code: "REST_BETWEEN_SHIFTS",
      dates: [c.date, next.date], basis: "company setting", rule: null,
      hard: true, text: `${p.name} has ${hoursOf(gap)} between the end ` +
        `of the ${dayWord(c.date)} shift and the start of the ` +
        `${dayWord(next.date)} shift. The company setting is at least ` +
        `${hoursOf(min)}. This is not a legal figure: counsel to confirm.` });
  });
  return out;
}

function weekCap(cells: ShiftCell[], p: Person, s: ShiftSettings):
  ShiftWarning[] {
  const packWeek = timeParamsOn(cells[0]?.date ?? "2026-11-02")
    .maxNormalMinutesPerWeek.v;
  if (s.weeklyCapMinutes >= packWeek) return [];
  const out: ShiftWarning[] = [];
  for (let i = 0; i + 6 < cells.length; i += 7) {
    const wk = cells.slice(i, i + 7).filter(isShift);
    const total = wk.reduce((n, c) => n + netMinutes(shiftSlot(
      shiftDef(c.shiftId!), c.ramadan, c.date)), 0);
    if (total <= s.weeklyCapMinutes) continue;
    out.push({ id: `warn:${p.id}:WEEK_COMPANY_CAP:${cells[i]!.date}`,
      employeeId: p.id, code: "WEEK_OVER_COMPANY_CAP",
      dates: [cells[i]!.date], basis: "company setting", rule: null,
      hard: true, text: `${p.name} is rostered ${hoursOf(total)} in the ` +
        `week of ${dayWord(cells[i]!.date)}; the company cap is ` +
        `${hoursOf(s.weeklyCapMinutes)}.` });
  }
  return out;
}

/** Checks for one person over consecutive days (the whole roster). */
export function checkPerson(p: Person, cells: ShiftCell[],
  unavailable: ReadonlySet<string>, s: ShiftSettings): ShiftWarning[] {
  if (cells.length === 0) return [];
  const params = timeParamsOn(cells[0]!.date);
  const flags = checkRoster({ employeeId: p.id, days: cells.map(dayOf) },
    params);
  const law = flags.map((f): ShiftWarning => ({
    id: `warn:${p.id}:${f.code}:${f.dates[0]!}`, employeeId: p.id,
    code: f.code, dates: f.dates, text: say(f, p.name),
    basis: "rule pack", rule: ruleRef(f.rule), hard: false }));
  const away = cells.filter((c) => isShift(c) &&
    unavailable.has(`${p.id}|${c.date}`)).map((c): ShiftWarning => ({
    id: `warn:${p.id}:AVAILABILITY:${c.date}`, employeeId: p.id,
    code: "AVAILABILITY", dates: [c.date], basis: "person's own entry",
    rule: null, hard: false, text: `${p.name} said they cannot work ` +
      `${dayWord(c.date)}.` }));
  return [...law, ...restBetween(cells, p, s.minRestMinutes),
    ...weekCap(cells, p, s), ...away];
}

/* ------------------------------ extra pay ------------------------ */

export interface DayLine { date: string; label: string;
  workedMinutes: number; overtimeMinutes: number; nightMinutes: number;
  restDayMinutes: number; trace: TraceLine[] }

export interface ExtraPay {
  overtimeMinutes: number;
  nightMinutes: number;
  restDays: number;
  holidayDays: number;
  amount: Fils;
  days: DayLine[];
  /** The engine's own payslip lines for it. */
  money: TraceLine[];
}

const NONE: ExtraPay = { overtimeMinutes: 0, nightMinutes: 0, restDays: 0,
  holidayDays: 0, amount: fils(0n), days: [], money: [] };

const memo = new Map<string, { gross: Fils; trace: TraceLine[] }>();

function slip(e: DemoEmployee, year: number, month: number,
  overtime: OvertimeEntry[], restDayWork: RestDayWork[]) {
  const key = `${e.id}|${year}-${month}|${JSON.stringify(overtime)}|` +
    JSON.stringify(restDayWork);
  const hit = memo.get(key);
  if (hit !== undefined) return hit;
  const input = { ...payslipInput(e, { year, month }), overtime,
    restDayWork };
  const r = e.workerClass === "uae-national" ? payslipWithoutPension(input)
    : calculatePayslip(input, DEFAULT_PAYROLL_PACKS);
  const out = { gross: r.value.gross, trace: r.trace };
  memo.set(key, out);
  return out;
}

const MONEY_IDS = ["earn.overtime", "earn.rest-day", "earn.holiday"];

/**
 * What the roster adds to a person's pay beyond salary: each shift is
 * run through the engine's day sheet as if worked as rostered; the
 * overtime, rest-day and holiday minutes it finds are priced by the
 * payslip (with and without), so the figure is the engine's.
 */
export function extraPay(e: DemoEmployee, cells: ShiftCell[]): ExtraPay {
  const days: DayLine[] = [];
  const ot: Record<string, OvertimeEntry[]> = {};
  const rest: Record<string, RestDayWork[]> = {};
  for (const c of cells.filter(isShift)) {
    const def = shiftDef(c.shiftId!);
    const worked = partsFor(def, c.ramadan, c.date);
    const kind = c.holiday !== null ? "holiday" as const
      : isWorkingDay(c.date) ? "work" as const : "rest" as const;
    const sheet = computeDaySheet({ date: c.date, kind,
      shift: shiftSlot(def, c.ramadan, c.date), worked, openRecord: false,
      ramadan: c.ramadan, leave: "none" }, timeParamsOn(c.date));
    const m = c.date.slice(0, 7);
    if (sheet.overtimeMinutes > 0) {
      (ot[m] ??= []).push({ date: c.date, minutes: sheet.overtimeMinutes,
        nightMinutes: sheet.overtimeNightMinutes });
    }
    if (sheet.restDayWorkMinutes > 0) {
      (rest[m] ??= []).push({ date: c.date, compensation: "pay",
        kind: kind === "holiday" ? "holiday" : "rest-day" });
    }
    if (sheet.overtimeMinutes + sheet.restDayWorkMinutes > 0) {
      days.push({ date: c.date, label: def.label,
        workedMinutes: sheet.workedMinutes,
        overtimeMinutes: sheet.overtimeMinutes,
        nightMinutes: sheet.overtimeNightMinutes,
        restDayMinutes: sheet.restDayWorkMinutes, trace: sheet.trace });
    }
  }
  const months = [...new Set([...Object.keys(ot), ...Object.keys(rest)])];
  if (months.length === 0) return NONE;
  let amount = 0n;
  const money: TraceLine[] = [];
  for (const m of months) {
    const y = Number(m.slice(0, 4));
    const mo = Number(m.slice(5));
    const a = slip(e, y, mo, ot[m] ?? [], rest[m] ?? []);
    const b = slip(e, y, mo, [], []);
    amount += a.gross - b.gross;
    money.push(...a.trace.filter((t) => MONEY_IDS.some((id) =>
      t.id.startsWith(id))));
  }
  const sum = (f: (x: OvertimeEntry) => number) =>
    Object.values(ot).flat().reduce((n, x) => n + f(x), 0);
  return { overtimeMinutes: sum((x) => x.minutes),
    nightMinutes: sum((x) => x.nightMinutes),
    restDays: Object.values(rest).flat().filter((x) =>
      x.kind === "rest-day").length,
    holidayDays: Object.values(rest).flat().filter((x) =>
      x.kind === "holiday").length,
    amount: fils(amount), days, money };
}

/** What changing a person's cells costs: after less before. */
export function costOfChange(e: DemoEmployee, before: ShiftCell[],
  after: ShiftCell[]): { delta: Fils; before: ExtraPay; after: ExtraPay } {
  const b = extraPay(e, before);
  const a = extraPay(e, after);
  return { delta: fils(a.amount - b.amount), before: b, after: a };
}
