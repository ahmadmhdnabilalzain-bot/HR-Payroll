import {
  EMPLOYMENT_PACKS,
  EngineError,
  LABOUR_NOT_COMPUTED,
  LABOUR_RULES_PACKS,
  addDays,
  cancellationDue,
  hireReminders,
  noticeStartWithLeave,
  type CancellationDue,
  type HireReminder,
  type HireReminders,
  type IcpGraceCategory,
  type NoticeWithLeave,
  type ReminderKind,
  type TraceLine,
  type Traced,
} from "@payroll/engine";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { requestRows, type RequestRow } from "../demo/time-off";
import type { T } from "../i18n/t";
import { isLive, rowsOf } from "../resign/model";
import { noticeFor, type Notice } from "../resign/notice";

/**
 * Labour rules: reminders from the confirmed day counts, the end of
 * employment, notice with leave and a statutory reference. Everything
 * is read from the app's own records and the engine's labour-rules
 * pack (read only); the one slice is the log of reminders booked as
 * tasks. A reminder is the company's own, never a filing. Pure.
 */
export type LrKind = "hire-book" | "exit-book";

export interface LrEntry { seq: number; kind: LrKind; ref: string;
  taskId: string; by: string; on: string }

/** The real entry date HR entered for a person (into the country, or
 * change of status). The latest line of a person is the one in use. */
export interface EntryLine { seq: number; personId: string;
  /** The entry date, or "" when HR went back to the joining date. */
  date: string; by: string; on: string }

export interface LabourRulesSlice {
  labourRules: { log: LrEntry[]; seq: number; entries: EntryLine[] };
}

export const LABOUR_RULES_INITIAL: LabourRulesSlice =
  { labourRules: { log: [], seq: 1, entries: [] } };

/** The entry date HR entered for a person, or null. */
export const entryOf = (s: LabourRulesSlice, personId: string):
  string | null => {
  const mine = (s.labourRules.entries ?? []).filter((e) =>
    e.personId === personId);
  const last = mine[mine.length - 1];
  return last === undefined || last.date === "" ? null : last.date;
};

/** The task a reminder was booked as, or null. */
export const bookedTask = (s: LabourRulesSlice, ref: string): string | null =>
  s.labourRules.log.find((e) => e.ref === ref)?.taskId ?? null;

/** Days back a joiner stays listed, and days ahead a permit end is. */
export const JOINED_WITHIN_DAYS = 90;
export const PERMIT_AHEAD_DAYS = 150;
export const PERMIT_BACK_DAYS = 30;

export interface HireRow {
  ref: string;
  personId: string;
  name: string;
  kind: ReminderKind;
  date: string;
  /** Days of the rule (from the pack), for the sentence. */
  days: number;
  /** The date the sentence is about (permit end), or "". */
  end: string;
  /** The entry date the application date counts from, and where it
   * came from: entered by HR, or the joining date as a stand-in. */
  entryOn: string;
  entrySource: "entered" | "joining";
  sourceId: string;
  sourceUrl: string;
  trace: readonly TraceLine[];
  taskId: string | null;
}

/** The unconfirmed hire steps, with the pack's own reason. */
export const HIRE_NOT_COMPUTED = ["hirePermitAfterOfferDays",
  "hireMedicalTestDays", "hireEmiratesIdDays", "hireWpsSetupDays"] as const;

export const notComputedKeys = (): string[] =>
  Object.keys(LABOUR_NOT_COMPUTED);

function daysOf(r: HireReminder, tr: readonly TraceLine[]): number {
  const id = r.kind === "work-permit-application" ? "labour.hire.permit"
    : r.kind === "work-permit-renewal" ? "labour.hire.renewal"
      : "labour.hire.transfer";
  const v = tr.find((l) => l.id === id)?.rules[0]?.value;
  return v === undefined ? 0 : Number(v);
}

/** Reminders for people who joined lately or whose permit ends soon. */
export function hireRows(d: DemoData, s: LabourRulesSlice): HireRow[] {
  const asOf = d.people.asOf;
  const cards = new Map<string, string>();
  for (const x of d.documents()) {
    if (x.kind.en !== "Labour card") continue;
    const was = cards.get(x.employeeId);
    if (was === undefined || x.expiresOn < was) {
      cards.set(x.employeeId, x.expiresOn);
    }
  }
  const out: HireRow[] = [];
  for (const p of d.people.people()) {
    if (p.status === "left") continue;
    // The 60-day rule runs from entry into the country or change of
    // status, not joining: HR's entered date, else joining as a
    // stand-in (said on the row).
    const entered = entryOf(s, p.id);
    const from = entered ?? p.joinedOn;
    const entry = from >= addDays(asOf, -JOINED_WITHIN_DAYS) ? from : null;
    const end = cards.get(p.id) ?? null;
    const permit = end !== null && end >= addDays(asOf, -PERMIT_BACK_DAYS)
      && end <= addDays(asOf, PERMIT_AHEAD_DAYS) ? end : null;
    if (entry === null && permit === null) continue;
    let r: Traced<HireReminders>;
    try {
      r = hireReminders({ entryOrStatusChangeDate: entry,
        permitExpiryDate: permit });
    } catch (e) {
      // A date before the first rule pack: no reminder, no crash.
      if (e instanceof EngineError && e.code === "NO_PACK_FOR_DATE") {
        continue;
      }
      throw e;
    }
    for (const x of r.value.reminders) {
      const ref = `${p.id}:${x.kind}:${x.date}`;
      out.push({ ref, personId: p.id, name: p.name.en, kind: x.kind,
        date: x.date, days: daysOf(x, r.trace),
        end: x.kind === "work-permit-renewal" ? permit ?? "" : "",
        entryOn: from, entrySource: entered === null ? "joining"
          : "entered",
        sourceId: x.sourceId, sourceUrl: x.sourceUrl, trace: r.trace,
        taskId: bookedTask(s, ref) });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) ||
    a.ref.localeCompare(b.ref));
}

export interface LeaverRow {
  ref: string;
  personId: string;
  name: string;
  /** "left": the person has gone; "request": a resignation on record. */
  source: "left" | "request";
  endOn: string;
  due: Traced<CancellationDue>;
  taskId: string | null;
}

export const ICP_CATEGORIES: readonly IcpGraceCategory[] =
  ["long-term-residence", "skilled-or-property-owner",
    "guarantor-or-host", "other"];

/** People who left, and resignations on record, with the dues date. */
export function leaverRows(d: DemoData, st: DemoState,
  cat: IcpGraceCategory): LeaverRow[] {
  const seen = new Set<string>();
  const rows: LeaverRow[] = [];
  const add = (personId: string, name: string, source: "left" | "request",
    endOn: string): void => {
    const key = `${personId}:${endOn}`;
    if (seen.has(key) || endOn === "") return;
    seen.add(key);
    const ref = `${personId}:exit:${endOn}`;
    let due: Traced<CancellationDue>;
    try {
      due = cancellationDue(endOn, { category: cat,
        residenceCancelledOn: null });
    } catch (e) {
      // Before the first rule pack nothing is computed: no row, no
      // crash.
      if (e instanceof EngineError && e.code === "NO_PACK_FOR_DATE") return;
      throw e;
    }
    rows.push({ ref, personId, name, source, endOn, due,
      taskId: bookedTask(st, ref) });
  };
  for (const p of d.people.people()) {
    if (p.leftOn !== null) add(p.id, p.name.en, "left", p.leftOn);
  }
  for (const r of rowsOf(d, st)) {
    if (isLive(r)) add(r.employeeId, r.name, "request", r.lastDay);
  }
  return rows.sort((a, b) => a.endOn.localeCompare(b.endOn));
}

export interface LeaveOption { id: string; type: string; from: string;
  to: string; state: RequestRow["state"] }

/** Leave (booked or waiting) that covers the notice date. */
export function leaveCovering(d: DemoData, st: DemoState,
  personId: string, noticeOn: string): LeaveOption[] {
  const types = d.people.leaveTypes();
  return requestRows(d, st).filter((r) => r.employeeId === personId &&
    (r.state === "booked" || r.state === "waiting") &&
    r.startDate <= noticeOn && noticeOn <= r.endDate)
    .map((r) => ({ id: r.id, type: types.find((x) =>
      x.id === r.leaveTypeId)?.name.en ?? r.leaveTypeId,
    from: r.startDate, to: r.endDate, state: r.state }));
}

/** Plain fallback of the message for a date before the first pack. */
export const NO_PACK_TEXT = "No rule pack for dates before 2022-02-02: " +
  "nothing is computed.";

const hasPack = (on: string): boolean => LABOUR_RULES_PACKS.some((x) =>
  x.effectiveFrom <= on && (x.effectiveTo === null || on < x.effectiveTo));

export interface NoticeIn { personId: string; noticeOn: string;
  leaveId: string | null; agreedOn: string | null }

export type NoticeOut =
  | { ok: true; base: Extract<Notice, { ok: true }>; leave: LeaveOption | null;
    returnOn: string | null; res: Traced<NoticeWithLeave> }
  | { ok: false; text: string };

/** The start of notice and the last working day, with the leave. */
export function noticeOut(d: DemoData, st: DemoState, i: NoticeIn, t: T,
  badAgreed: string, noPack: string = NO_PACK_TEXT): NoticeOut {
  // A date before the first pack gets its own message, not the
  // generic rule one.
  if (!hasPack(i.noticeOn)) return { ok: false, text: noPack };
  const base = noticeFor(d, i.personId, i.noticeOn, t);
  if (!base.ok) return { ok: false, text: base.text };
  const leave = leaveCovering(d, st, i.personId, i.noticeOn)
    .find((x) => x.id === i.leaveId) ?? null;
  const returnOn = leave === null ? null : addDays(leave.to, 1);
  try {
    const res = noticeStartWithLeave({ noticeGivenDate: i.noticeOn,
      noticeDays: base.noticeDays, scheduledReturnDate: returnOn,
      agreedStartDate: i.agreedOn });
    return { ok: true, base, leave, returnOn, res };
  } catch (e) {
    if (e instanceof EngineError) {
      return { ok: false, text: e.code === "NO_PACK_FOR_DATE" ? noPack
        : badAgreed };
    }
    throw e;
  }
}

export interface RuleRow { key: string; value: string; status: string;
  packId: string; source: string | null }

/** The distinct rules behind a figure, each with its source link. */
export function rulesUsed(trace: readonly TraceLine[]): RuleRow[] {
  const packs = [...LABOUR_RULES_PACKS, ...EMPLOYMENT_PACKS];
  const seen = new Map<string, RuleRow>();
  for (const l of trace) {
    for (const r of l.rules) {
      if (seen.has(r.key)) continue;
      const pack = packs.find((p) => p.id === r.packId &&
        p.version === r.packVersion);
      seen.set(r.key, { key: r.key, value: r.value, status: r.status,
        packId: r.packId, source: pack?.params[r.key]?.source?.url ?? null });
    }
  }
  return [...seen.values()];
}

/** A value of the labour pack on a day (a number, text or flag). */
export function packValue(key: string, on: string): string | null {
  const p = LABOUR_RULES_PACKS.find((x) => x.effectiveFrom <= on &&
    (x.effectiveTo === null || on < x.effectiveTo));
  const v = p?.params[key]?.value;
  return v === undefined || v === null ? null : String(v);
}

/** The first day of the month after `YYYY-MM` plus `day - 1` days. */
export function nextMonthDay(month: string, day: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return addDays(`${String(ny)}-${String(nm).padStart(2, "0")}-01`,
    day - 1);
}

/** Whole fils as the plain decimal text a field takes ("933730.94"). */
export function plainAmount(f: bigint): string {
  return `${String(f / 100n)}.${String(f % 100n).padStart(2, "0")}`;
}

/** The key a "Not computed" reason is shown under, for the words. */
export const isEmiKey = (k: string): boolean => k.startsWith("emi");
