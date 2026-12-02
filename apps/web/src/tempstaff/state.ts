import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import { addDays, dayNumber, isIso, isMonday, weekDates } from "./dates";
import { daysProblem, sheetMinutes, type DayEntry } from "./hours";
import { agencyUsable, workingFor } from "./model";

/**
 * Temp-worker staffing (ATT-026). Agencies, the temps they supply, a
 * week schedule, timesheets and the invoice check. Temps are NOT
 * employees: nothing here touches the roster, a payslip, a headcount
 * or the ledger. The app only RECORDS the licence number the client
 * wrote down and the date the client checked it; it asserts nothing
 * about any authority. Every action carries its own date and author,
 * nothing reads a clock, and a no-op returns the same object so it
 * writes no audit line. Nothing is deleted: a placement is lifted, a
 * sheet is reopened, a hand-off is taken back.
 */
export type AgencyStatus = "active" | "suspended";

export interface Agency {
  id: string;
  /** "AGY-0001": what the audit trail and the lists call it. */
  ref: string;
  name: string;
  /** The licence number as the client wrote it down. */
  licenceNo: string;
  /** The day the CLIENT checked the licence; null: not yet recorded. */
  checkedOn: string | null;
  checkedBy: string;
  /** The day the check must be repeated (the client's own policy). */
  reviewOn: string | null;
  status: AgencyStatus;
  registeredOn: string;
}

export interface Worker {
  id: string;
  ref: string;
  name: string;
  agencyId: string;
  trade: string;
  /** Hourly rate agreed with the agency, in fils. */
  rateFils: number;
  active: boolean;
}

export interface Placement {
  id: string;
  workerId: string;
  date: string;
  siteId: string;
}

export type SheetStatus = "submitted" | "signed" | "declined";

export interface SheetEvent {
  kind: "entered" | "signed" | "declined" | "reopened";
  on: string;
  by: string;
}

export interface Sheet {
  id: string;
  ref: string;
  workerId: string;
  agencyId: string;
  siteId: string;
  /** The Monday of the week. */
  weekStart: string;
  days: DayEntry[];
  minutes: number;
  status: SheetStatus;
  /** The reason for a decline. */
  reason: string;
  /** The agreed rate, frozen when the sheet is signed off. */
  rateFils: number | null;
  events: SheetEvent[];
}

export interface Handoff {
  on: string;
  by: string;
  expected: number;
  minutes: number;
  diff: number;
  note: string;
}

export interface InvoiceCheck {
  id: string;
  agencyId: string;
  /** First and last week (Mondays) of the period. */
  from: string;
  to: string;
  /** The total on the agency's invoice, in fils. */
  totalFils: number;
  /** The agency's own invoice number, as written. */
  invoiceRef: string;
  recordedOn: string;
  recordedBy: string;
  /** "Ready for payables": a plain record, nothing is posted. */
  handoff: Handoff | null;
}

export interface TempSlice {
  tmpAgencies: Agency[];
  tmpWorkers: Worker[];
  tmpPlaces: Placement[];
  tmpSheets: Sheet[];
  tmpInvoices: InvoiceCheck[];
}

export const TEMP_INITIAL: TempSlice = { tmpAgencies: [], tmpWorkers: [],
  tmpPlaces: [], tmpSheets: [], tmpInvoices: [] };

interface Stamp { on: string; by: string }

export type TempAction =
  | ({ type: "tmp-agency-add"; name: string; licenceNo: string;
    checkedOn: string | null; checkedBy: string;
    reviewOn: string | null } & Stamp)
  | ({ type: "tmp-agency-check"; id: string; licenceNo: string;
    checkedOn: string; checkedBy: string; reviewOn: string } & Stamp)
  | ({ type: "tmp-agency-status"; id: string; status: AgencyStatus }
    & Stamp)
  | ({ type: "tmp-worker-add"; name: string; agencyId: string;
    trade: string; rateFils: number } & Stamp)
  | ({ type: "tmp-worker-rate"; id: string; rateFils: number } & Stamp)
  | ({ type: "tmp-worker-active"; id: string; active: boolean } & Stamp)
  | ({ type: "tmp-place"; workerId: string; date: string;
    siteId: string } & Stamp)
  | ({ type: "tmp-unplace"; workerId: string; date: string } & Stamp)
  | ({ type: "tmp-copy-week"; from: string; to: string;
    siteId: string | null } & Stamp)
  | ({ type: "tmp-sheet-enter"; workerId: string; weekStart: string;
    days: DayEntry[] } & Stamp)
  | ({ type: "tmp-sheet-sign"; id: string } & Stamp)
  | ({ type: "tmp-sheet-decline"; id: string; reason: string } & Stamp)
  | ({ type: "tmp-sheet-reopen"; id: string } & Stamp)
  | ({ type: "tmp-invoice-total"; agencyId: string; from: string;
    to: string; totalFils: number; invoiceRef: string } & Stamp)
  | ({ type: "tmp-invoice-handoff"; id: string; note: string } & Stamp)
  | ({ type: "tmp-invoice-take-back"; id: string } & Stamp);

const blank = (x: string): boolean => x.trim() === "";
const pad4 = (n: number): string => String(n).padStart(4, "0");
const money = (n: number): boolean => Number.isSafeInteger(n) && n > 0;

export const placeId = (workerId: string, date: string): string =>
  `${workerId}@${date}`;
export const invoiceId = (agencyId: string, from: string, to: string):
  string => `${agencyId}@${from}@${to}`;

/** Is a handed-off invoice covering this sheet's agency and week? */
export const handedOff = (s: TempSlice, sh: Sheet): boolean =>
  s.tmpInvoices.some((i) => i.handoff !== null &&
    i.agencyId === sh.agencyId && i.from <= sh.weekStart &&
    sh.weekStart <= i.to);

function patchSheet<S extends TempSlice>(s: S, id: string,
  fn: (x: Sheet) => Sheet | null): S {
  const at = s.tmpSheets.findIndex((x) => x.id === id);
  const cur = s.tmpSheets[at];
  if (cur === undefined) return s;
  const next = fn(cur);
  if (next === null) return s;
  return { ...s, tmpSheets: s.tmpSheets.map((x, i) =>
    i === at ? next : x) };
}

const sameDays = (a: readonly DayEntry[], b: readonly DayEntry[]):
  boolean => a.length === b.length && a.every((x, i) => {
  const y = b[i];
  return y !== undefined && x.date === y.date && x.start === y.start &&
    x.end === y.end && x.breakMin === y.breakMin;
});

export function reduceTemp<S extends TempSlice>(s: S, a: TempAction): S {
  switch (a.type) {
    case "tmp-agency-add": {
      if (blank(a.name) || blank(a.licenceNo)) return s;
      const checked = a.checkedOn !== null;
      if (checked && (!isIso(a.checkedOn ?? "") || blank(a.checkedBy) ||
        a.reviewOn === null || !isIso(a.reviewOn) ||
        (a.checkedOn ?? "") > a.on || a.reviewOn < (a.checkedOn ?? ""))) {
        return s;
      }
      const n = s.tmpAgencies.length + 1;
      const row: Agency = { id: `ag-${n}`, ref: `AGY-${pad4(n)}`,
        name: a.name.trim(), licenceNo: a.licenceNo.trim(),
        checkedOn: a.checkedOn, checkedBy: checked ? a.checkedBy.trim()
          : "", reviewOn: checked ? a.reviewOn : null, status: "active",
        registeredOn: a.on };
      return { ...s, tmpAgencies: [...s.tmpAgencies, row] };
    }
    case "tmp-agency-check": {
      const at = s.tmpAgencies.find((x) => x.id === a.id);
      if (at === undefined || blank(a.licenceNo) || blank(a.checkedBy) ||
        !isIso(a.checkedOn) || !isIso(a.reviewOn) || a.checkedOn > a.on ||
        a.reviewOn < a.checkedOn) return s;
      if (at.licenceNo === a.licenceNo.trim() &&
        at.checkedOn === a.checkedOn && at.reviewOn === a.reviewOn &&
        at.checkedBy === a.checkedBy.trim()) return s;
      return { ...s, tmpAgencies: s.tmpAgencies.map((x) => x.id === a.id
        ? { ...x, licenceNo: a.licenceNo.trim(), checkedOn: a.checkedOn,
          checkedBy: a.checkedBy.trim(), reviewOn: a.reviewOn } : x) };
    }
    case "tmp-agency-status": {
      const at = s.tmpAgencies.find((x) => x.id === a.id);
      if (at === undefined || at.status === a.status) return s;
      return { ...s, tmpAgencies: s.tmpAgencies.map((x) => x.id === a.id
        ? { ...x, status: a.status } : x) };
    }
    case "tmp-worker-add": {
      if (blank(a.name) || blank(a.trade) || !money(a.rateFils) ||
        !s.tmpAgencies.some((x) => x.id === a.agencyId)) return s;
      const n = s.tmpWorkers.length + 1;
      const row: Worker = { id: `wk-${n}`, ref: `TMP-${pad4(n)}`,
        name: a.name.trim(), agencyId: a.agencyId, trade: a.trade.trim(),
        rateFils: a.rateFils, active: true };
      return { ...s, tmpWorkers: [...s.tmpWorkers, row] };
    }
    case "tmp-worker-rate": {
      const w = s.tmpWorkers.find((x) => x.id === a.id);
      if (w === undefined || !money(a.rateFils) ||
        w.rateFils === a.rateFils) return s;
      return { ...s, tmpWorkers: s.tmpWorkers.map((x) => x.id === a.id
        ? { ...x, rateFils: a.rateFils } : x) };
    }
    case "tmp-worker-active": {
      const w = s.tmpWorkers.find((x) => x.id === a.id);
      if (w === undefined || w.active === a.active) return s;
      return { ...s, tmpWorkers: s.tmpWorkers.map((x) => x.id === a.id
        ? { ...x, active: a.active } : x) };
    }
    case "tmp-place": {
      const w = s.tmpWorkers.find((x) => x.id === a.workerId);
      const ag = s.tmpAgencies.find((x) => x.id === w?.agencyId);
      if (w === undefined || ag === undefined || !w.active ||
        blank(a.siteId) || !isIso(a.date) ||
        !agencyUsable(ag, a.date).ok) return s;
      const id = placeId(a.workerId, a.date);
      if (s.tmpPlaces.some((p) => p.id === id)) return s;
      return { ...s, tmpPlaces: [...s.tmpPlaces,
        { id, workerId: a.workerId, date: a.date, siteId: a.siteId }] };
    }
    case "tmp-unplace": {
      const id = placeId(a.workerId, a.date);
      if (!s.tmpPlaces.some((p) => p.id === id)) return s;
      // A week with a sheet on it keeps its placements.
      const week = s.tmpSheets.some((x) => x.workerId === a.workerId &&
        weekDates(x.weekStart).includes(a.date));
      if (week) return s;
      return { ...s, tmpPlaces: s.tmpPlaces.filter((p) => p.id !== id) };
    }
    case "tmp-copy-week": {
      if (!isMonday(a.from) || !isMonday(a.to) || a.from === a.to) {
        return s;
      }
      const shift = dayNumber(a.to) - dayNumber(a.from);
      const src = weekDates(a.from);
      const have = new Set(s.tmpPlaces.map((p) => p.id));
      const add: Placement[] = [];
      for (const p of s.tmpPlaces) {
        if (!src.includes(p.date)) continue;
        if (a.siteId !== null && p.siteId !== a.siteId) continue;
        const w = s.tmpWorkers.find((x) => x.id === p.workerId);
        const ag = s.tmpAgencies.find((x) => x.id === w?.agencyId);
        const date = addDays(p.date, shift);
        const id = placeId(p.workerId, date);
        if (w === undefined || ag === undefined || !w.active ||
          have.has(id) || !agencyUsable(ag, date).ok) continue;
        have.add(id);
        add.push({ id, workerId: p.workerId, date, siteId: p.siteId });
      }
      return add.length === 0 ? s
        : { ...s, tmpPlaces: [...s.tmpPlaces, ...add] };
    }
    case "tmp-sheet-enter": {
      const w = s.tmpWorkers.find((x) => x.id === a.workerId);
      if (w === undefined || !isMonday(a.weekStart) ||
        daysProblem(a.weekStart, a.days) !== "none") return s;
      const week = new Set(weekDates(a.weekStart));
      const placed = s.tmpPlaces.filter((p) => p.workerId === w.id &&
        week.has(p.date)).sort((x, y) => x.date.localeCompare(y.date));
      const first = placed[0];
      if (first === undefined) return s;
      const days = [...a.days].sort((x, y) =>
        x.date.localeCompare(y.date)).map((d) => ({ ...d }));
      const old = s.tmpSheets.find((x) => x.workerId === w.id &&
        x.weekStart === a.weekStart);
      if (old === undefined) {
        const n = s.tmpSheets.length + 1;
        const row: Sheet = { id: `ts-${n}`, ref: `TS-${pad4(n)}`,
          workerId: w.id, agencyId: w.agencyId, siteId: first.siteId,
          weekStart: a.weekStart, days, minutes: sheetMinutes(days),
          status: "submitted", reason: "", rateFils: null,
          events: [{ kind: "entered", on: a.on, by: a.by }] };
        return { ...s, tmpSheets: [...s.tmpSheets, row] };
      }
      if (old.status === "signed") return s;
      if (old.status === "submitted" && sameDays(old.days, days)) return s;
      return patchSheet(s, old.id, (x) => ({ ...x, days,
        minutes: sheetMinutes(days), status: "submitted", reason: "",
        events: [...x.events, { kind: "entered", on: a.on, by: a.by }] }));
    }
    case "tmp-sheet-sign":
      return patchSheet(s, a.id, (x) => {
        const w = s.tmpWorkers.find((y) => y.id === x.workerId);
        return x.status !== "submitted" || w === undefined ? null
          : { ...x, status: "signed", rateFils: w.rateFils,
            events: [...x.events, { kind: "signed", on: a.on,
              by: a.by }] };
      });
    case "tmp-sheet-decline":
      // The one rule for every decline: no valid reason, no decline.
      return patchSheet(s, a.id, (x) => x.status !== "submitted" ||
        !isDeclineReason(a.reason) ? null : { ...x, status: "declined",
        reason: cleanReason(a.reason), events: [...x.events,
          { kind: "declined", on: a.on, by: a.by }] });
    case "tmp-sheet-reopen":
      return patchSheet(s, a.id, (x) => x.status !== "signed" ||
        handedOff(s, x) ? null : { ...x, status: "submitted",
        rateFils: null, events: [...x.events, { kind: "reopened",
          on: a.on, by: a.by }] });
    case "tmp-invoice-total": {
      if (!s.tmpAgencies.some((x) => x.id === a.agencyId) ||
        !isMonday(a.from) || !isMonday(a.to) || a.from > a.to ||
        !Number.isSafeInteger(a.totalFils) || a.totalFils < 0 ||
        blank(a.invoiceRef)) return s;
      const id = invoiceId(a.agencyId, a.from, a.to);
      const old = s.tmpInvoices.find((x) => x.id === id);
      if (old?.handoff != null) return s;
      if (old !== undefined && old.totalFils === a.totalFils &&
        old.invoiceRef === a.invoiceRef.trim()) return s;
      const row: InvoiceCheck = { id, agencyId: a.agencyId, from: a.from,
        to: a.to, totalFils: a.totalFils, invoiceRef: a.invoiceRef.trim(),
        recordedOn: a.on, recordedBy: a.by, handoff: null };
      return { ...s, tmpInvoices: old === undefined
        ? [...s.tmpInvoices, row]
        : s.tmpInvoices.map((x) => x.id === id ? row : x) };
    }
    case "tmp-invoice-handoff": {
      const inv = s.tmpInvoices.find((x) => x.id === a.id);
      if (inv === undefined || inv.handoff !== null) return s;
      const w = workingFor(s, inv.agencyId, inv.from, inv.to,
        inv.totalFils);
      if (w.waiting > 0 || w.lines.length === 0) return s;
      if (w.diff !== 0 && blank(a.note)) return s;
      const handoff: Handoff = { on: a.on, by: a.by,
        expected: w.expected, minutes: w.minutes, diff: w.diff ?? 0,
        note: a.note.trim() };
      return { ...s, tmpInvoices: s.tmpInvoices.map((x) =>
        x.id === a.id ? { ...x, handoff } : x) };
    }
    case "tmp-invoice-take-back": {
      const inv = s.tmpInvoices.find((x) => x.id === a.id);
      if (inv?.handoff == null) return s;
      return { ...s, tmpInvoices: s.tmpInvoices.map((x) =>
        x.id === a.id ? { ...x, handoff: null } : x) };
    }
  }
}
