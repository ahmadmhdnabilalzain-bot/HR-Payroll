import {
  accruedHalves,
  addDays,
  balanceHalves,
  calculateGratuity,
  daysBetween,
  daysInMonth,
  EMPLOYMENT_PACKS,
  fils,
  formatIsoDate,
  GRATUITY_PACKS,
  mulDiv,
  parseIsoDate,
  requireParam,
  selectPack,
  settlementDueDate,
  type Fils,
  type GratuityOutcome,
  type RoundingMode,
} from "@payroll/engine";
import { AS_OF } from "./calendar";
import { ANNUAL_POLICY } from "./leave";
import { settlementOf } from "./settlement";
import type { DemoCompany, DemoEmployee, DemoLeaveRequest } from "./types";

/**
 * Live liability ticker (docs/specs/2026-11-29-intel-pay.md, section 1).
 * Every figure is the engine's: `calculateGratuity` for end of service,
 * the leave screens' own balance (`accruedHalves`, `balanceHalves`) at
 * the pack's leave-pay rate for unused leave, and `settlementOf` for a
 * leaver's payout. Whole fils. The accrual METHOD is a required tenant
 * setting: with none chosen the figures are "computed entitlement" only.
 */

export type AccrualMethodId = "statutory-entitlement" |
  "accrue-from-joining" | "actuarial-supplied";

export const ACCRUAL_METHODS: readonly { id: AccrualMethodId;
  label: string; text: string }[] = [
  { id: "statutory-entitlement", label: "Statutory entitlement",
    text: "The engine's end-of-service figure as if each person left on " +
      "the day. Nothing is spread over the years." },
  { id: "accrue-from-joining", label: "Accrue from joining",
    text: "Before the first year is complete the charge builds in a " +
      "straight line towards the first year's entitlement; after that it " +
      "is the engine's figure." },
  { id: "actuarial-supplied", label: "Actuarial figure supplied",
    text: "Your auditor's figure is typed in. The computed entitlement " +
      "stays beside it and the difference is its own line." },
];

/** The sentence on every figure that is not "the legal liability". */
export const LIABILITY_BASIS = "Computed entitlement: the labour-law " +
  "formula run by the engine on the last basic wage, as if the person " +
  "left on the day. Not an accounting provision until a method is chosen, " +
  "and not a statement of what the law requires of the company.";

export const FORECAST_ASSUMPTIONS: readonly string[] = [
  "Basic pay stays as it is today: no review, no promotion.",
  "Nobody leaves except the planned leavers entered by HR.",
  "Leave already approved counts as taken; no further leave is assumed.",
  "Leave left at a year end carries to the next year in full: the " +
    "company's carry-over limit is not set here.",
  "Unpaid leave is counted as 0 days, as in the gratuity provision report.",
];

export interface TickerPlannedLeaver { employeeId: string; lastDay: string;
  reason: string; enteredBy: string; enteredOn: string }

/** Entered by HR; the demo's three (FICTIONAL, sample dates). */
export const TICKER_PLANNED_LEAVERS: readonly TickerPlannedLeaver[] = [
  { employeeId: "emp-020", lastDay: "2027-01-15",
    reason: "Resignation handed in, notice running",
    enteredBy: "emp-029", enteredOn: "2026-10-20" },
  { employeeId: "emp-017", lastDay: "2027-02-28",
    reason: "Contract not renewed by agreement",
    enteredBy: "emp-029", enteredOn: "2026-10-22" },
  { employeeId: "emp-012", lastDay: "2027-06-30",
    reason: "Retirement planned, agreed with the General manager",
    enteredBy: "emp-028", enteredOn: "2026-10-23" },
];

type Sourced = "secondary" | "convention" | "official";
export interface TickerSource { key: string; status: string; note: string }

/** What the pack says about each parameter a figure rests on. */
export function tickerSourceStatuses(date: string = AS_OF): TickerSource[] {
  const pack = selectPack(GRATUITY_PACKS, date);
  const keys: [string, string][] = [
    ["dailyWageDivisor", "Day rate of the gratuity"],
    ["partYearProRata", "Part of a year"],
    ["leavePayDivisor", "Day rate of unused leave"],
    ["yearDayCount", "Days in a year"],
    ["endDateInclusive", "Last day counted"]];
  return keys.map(([key, note]) => ({ key, note,
    status: requireParam(pack, key).status }));
}

/** The one word beside a figure: the weakest source it rests on. */
export function tickerFigureStatus(kind: "gratuity" | "leave"): Sourced {
  const s = tickerSourceStatuses();
  const of = (k: string): string => s.find((x) => x.key === k)!.status;
  if (kind === "leave") return of("leavePayDivisor") as Sourced;
  const used = [of("dailyWageDivisor"), of("partYearProRata")];
  if (used.includes("convention")) return "convention";
  return used.includes("secondary") ? "secondary" : "official";
}

const year = (iso: string): number => parseIsoDate(iso).y;

/** Employed on the date (joined, and not yet past the last day). */
export const tickerEmployedOn = (e: DemoEmployee, date: string): boolean =>
  e.joiningDate <= date && (e.leavingDate === null || date <= e.leavingDate);

export interface TickerGratuity {
  outcome: GratuityOutcome | "unsupported";
  /** The engine's amount when it pays; null otherwise (never 0.00). */
  entitlement: Fils | null;
  reason: string;
  completedYears: number;
}

/** Gratuity for one person on a day, from the engine. */
export function tickerGratuityOn(e: DemoEmployee, date: string)
  : TickerGratuity {
  try {
    const g = calculateGratuity({ joiningDate: e.joiningDate,
      lastWorkingDate: date, unpaidLeaveDays: 0,
      lastBasicMonthly: e.basicMonthly, workerClass: e.workerClass },
    GRATUITY_PACKS).value;
    return { outcome: g.outcome, completedYears: g.completedYears,
      entitlement: g.outcome === "paid" ? g.amount : null,
      reason: g.reason };
  } catch (err) {
    return { outcome: "unsupported", entitlement: null, completedYears: 0,
      reason: err instanceof Error ? err.message : "not supported" };
  }
}

/** Joining date plus whole years (a 29 February joiner: 28 February). */
function anniversaryOf(joining: string, years: number): string {
  const j = parseIsoDate(joining);
  const y = j.y + years;
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const d = j.m === 2 && j.d === 29 && !leap ? 28 : j.d;
  return formatIsoDate({ y, m: j.m, d });
}

/** The figure the chosen method charges for one person on a day. */
export function tickerProvisionOf(method: AccrualMethodId | null,
  e: DemoEmployee, date: string, g: TickerGratuity): Fils | null {
  if (method === null || method === "actuarial-supplied" ||
    method === "statutory-entitlement") return g.entitlement;
  if (g.outcome === "paid") return g.entitlement;
  if (g.outcome !== "not-eligible") return null;
  // Straight line towards the entitlement on the first anniversary.
  const first = anniversaryOf(e.joiningDate, 1);
  const target = tickerGratuityOn(e, first).entitlement;
  if (target === null) return null;
  const done = BigInt(daysBetween(e.joiningDate, date) + 1);
  const span = BigInt(daysBetween(e.joiningDate, first) + 1);
  return mulDiv(target, done, span, "HALF_UP");
}

/** Annual leave remaining, in halves, as the leave screens count it. */
export function tickerLeaveHalves(e: DemoEmployee,
  reqs: readonly DemoLeaveRequest[], date: string): number {
  let carried = 0;
  let left = 0;
  const to = year(date);
  for (let y = Math.max(2026, year(e.joiningDate)); y <= to; y++) {
    const asOf = y < to ? `${String(y)}-12-31` : date;
    const accrued = accruedHalves(ANNUAL_POLICY, e.joiningDate, y, asOf);
    const taken = reqs.filter((r) => r.employeeId === e.id &&
      r.leaveTypeId === "lt-annual" && r.status === "approved" &&
      r.startDate.startsWith(String(y)))
      .map((r) => ({ date: r.startDate, halves: r.halves }));
    left = balanceHalves({ accruedHalves: accrued, carriedHalves: carried,
      carriedExpiresOn: null, adjustmentHalves: 0, taken,
      pendingHalves: 0, asOf }).availableHalves;
    carried = Math.max(0, left);
  }
  return Math.max(0, left);
}

/** Value of leave halves at the pack's own base, divisor and rounding. */
export function tickerLeaveValue(basic: Fils, halves: number, date: string)
  : Fils {
  const pack = selectPack(GRATUITY_PACKS, date);
  const divisor = BigInt(Number(requireParam(pack, "leavePayDivisor").value));
  const mode = requireParam(pack, "roundingMode").value as RoundingMode;
  return mulDiv(basic, BigInt(halves), 2n * divisor, mode);
}

export interface TickerRow {
  employeeId: string;
  name: string;
  departmentId: string;
  gratuity: TickerGratuity;
  /** The method's charge for gratuity, or the entitlement with none. */
  gratuityCharge: Fils | null;
  leaveHalves: number;
  leaveValue: Fils;
  /** Gratuity charge (0 when none applies) plus leave. */
  total: Fils;
}

export interface TickerDay {
  date: string;
  method: AccrualMethodId | null;
  rows: TickerRow[];
  gratuityTotal: Fils;
  /** What the engine gives with no method: the computed entitlement. */
  entitlementTotal: Fils;
  leaveTotal: Fils;
  total: Fils;
  /** actuarial-supplied: the supplied figure and its difference. */
  actuarial: { supplied: Fils; difference: Fils } | null;
}

const sum = (xs: readonly (Fils | null)[]): Fils =>
  fils(xs.reduce<bigint>((n, x) => n + (x ?? 0n), 0n));

/** Everyone employed on the date, from the engine. */
export function tickerOn(c: DemoCompany, date: string,
  method: AccrualMethodId | null, supplied: Fils | null = null)
  : TickerDay {
  const rows = c.employees.filter((e) => tickerEmployedOn(e, date))
    .map((e): TickerRow => {
      const g = tickerGratuityOn(e, date);
      const charge = tickerProvisionOf(method, e, date, g);
      const halves = tickerLeaveHalves(e, c.leaveRequests, date);
      const lv = tickerLeaveValue(e.basicMonthly, halves, date);
      return { employeeId: e.id, name: e.fullName,
        departmentId: e.departmentId, gratuity: g, gratuityCharge: charge,
        leaveHalves: halves, leaveValue: lv,
        total: fils((charge ?? 0n) + lv) };
    });
  const entitlementTotal = sum(rows.map((r) => r.gratuity.entitlement));
  const computed = sum(rows.map((r) => r.gratuityCharge));
  const act = method === "actuarial-supplied" && supplied !== null
    ? { supplied, difference: fils(supplied - entitlementTotal) } : null;
  const gratuityTotal = act === null ? computed : act.supplied;
  const leaveTotal = sum(rows.map((r) => r.leaveValue));
  return { date, method, rows, gratuityTotal, entitlementTotal, leaveTotal,
    total: fils(gratuityTotal + leaveTotal), actuarial: act };
}

export interface TickerPoint { date: string; gratuity: Fils; leave: Fils;
  total: Fils }

const planned = (c: DemoCompany, list: readonly TickerPlannedLeaver[])
  : Map<string, string> => new Map(list.filter((p) => c.employees
  .some((e) => e.id === p.employeeId)).map((p) => [p.employeeId,
  p.lastDay]));

/** Company totals on one day with the planned leavers gone after theirs. */
export function tickerTotalsOn(c: DemoCompany, date: string,
  method: AccrualMethodId | null, supplied: Fils | null,
  leavers: readonly TickerPlannedLeaver[]): TickerPoint {
  const gone = planned(c, leavers);
  const day = tickerOn(c, date, method, supplied);
  const rows = day.rows.filter((r) => {
    const last = gone.get(r.employeeId);
    return last === undefined || date <= last;
  });
  const gratuity = day.actuarial !== null ? day.gratuityTotal
    : sum(rows.map((r) => r.gratuityCharge));
  const leave = sum(rows.map((r) => r.leaveValue));
  return { date, gratuity, leave, total: fils(gratuity + leave) };
}

/** Day by day, from the date to the end of the month it falls in. */
export function tickerDaily(c: DemoCompany, from: string,
  method: AccrualMethodId | null, supplied: Fils | null,
  leavers: readonly TickerPlannedLeaver[]): TickerPoint[] {
  const p = parseIsoDate(from);
  const last = formatIsoDate({ y: p.y, m: p.m, d: daysInMonth(p.y, p.m) });
  const out: TickerPoint[] = [];
  for (let d = from; d <= last; d = addDays(d, 1)) {
    out.push(tickerTotalsOn(c, d, method, supplied, leavers));
  }
  return out;
}

/** The last day of each of the next `n` months after the date's month. */
export function tickerMonthEnds(from: string, n: number): string[] {
  const p = parseIsoDate(from);
  const out: string[] = [];
  for (let i = 0; i <= n; i++) {
    const idx = p.m - 1 + i;
    const y = p.y + Math.floor(idx / 12);
    const m = (idx % 12) + 1;
    out.push(formatIsoDate({ y, m, d: daysInMonth(y, m) }));
  }
  return out;
}

export type TickerEventKind = "anniversary" | "first-year" | "tier" |
  "probation-end" | "leaver";

export interface TickerEvent { date: string; kind: TickerEventKind;
  employeeId: string; text: string }

/** Dated events that move or explain the figures, from data. */
export function tickerEvents(c: DemoCompany, from: string, to: string,
  leavers: readonly TickerPlannedLeaver[]): TickerEvent[] {
  const out: TickerEvent[] = [];
  const inRange = (d: string): boolean => d >= from && d <= to;
  for (const e of c.employees) {
    if (!tickerEmployedOn(e, from) && !(e.joiningDate > from)) continue;
    const name = e.fullName;
    for (let y = 1; y <= 40; y++) {
      const d = anniversaryOf(e.joiningDate, y);
      if (d > to) break;
      if (!inRange(d) || e.workerClass !== "expat-full-time") continue;
      const kind: TickerEventKind = y === 1 ? "first-year" : y === 5 ? "tier"
        : "anniversary";
      out.push({ date: d, kind, employeeId: e.id, text: y === 1
        ? `${name} completes one year: the gratuity starts to count`
        : y === 5 ? `${name} completes five years: later years count 30 ` +
          "days each" : `${name}: ${String(y)} years of service` });
    }
    if (e.probationEndDate !== null && inRange(e.probationEndDate)) {
      out.push({ date: e.probationEndDate, kind: "probation-end",
        employeeId: e.id, text: `${name} completes probation (no change ` +
          "to the gratuity: it counts from the first full year)" });
    }
  }
  for (const p of leavers) {
    if (!inRange(p.lastDay)) continue;
    const e = c.employees.find((x) => x.id === p.employeeId);
    if (e === undefined) continue;
    out.push({ date: p.lastDay, kind: "leaver", employeeId: e.id,
      text: `${e.fullName}: planned last working day (${p.reason})` });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) ||
    a.employeeId.localeCompare(b.employeeId));
}

export interface TickerPayout { employeeId: string; name: string;
  lastDay: string; dueOn: string; gratuity: Fils; leave: Fils;
  total: Fils }

/** What a planned leaver would be paid: the settlement's own figure. */
export function tickerPayoutOf(c: DemoCompany,
  p: TickerPlannedLeaver): TickerPayout | null {
  const e = c.employees.find((x) => x.id === p.employeeId);
  if (e === undefined) return null;
  const s = settlementOf({ ...e, leavingDate: p.lastDay },
    c.leaveRequests, ANNUAL_POLICY.annualDays);
  const dueOn = settlementDueDate(p.lastDay, EMPLOYMENT_PACKS).value;
  return { employeeId: e.id, name: e.fullName, lastDay: p.lastDay, dueOn,
    gratuity: s.result.gratuity, leave: s.result.leavePay,
    total: s.result.total };
}

export interface TickerMonth { month: string; monthEnd: string;
  liability: Fils; change: Fils; outflow: Fils; payouts: TickerPayout[] }

/** Month by month: the liability at month end, its change and the cash. */
export function tickerCashFlow(c: DemoCompany, from: string,
  method: AccrualMethodId | null, supplied: Fils | null,
  leavers: readonly TickerPlannedLeaver[], months = 12): TickerMonth[] {
  const ends = tickerMonthEnds(from, months);
  const pays = leavers.map((p) => tickerPayoutOf(c, p))
    .filter((x): x is TickerPayout => x !== null);
  let prev = tickerTotalsOn(c, from, method, supplied, leavers).total;
  return ends.slice(1).map((end) => {
    const month = end.slice(0, 7);
    const t = tickerTotalsOn(c, end, method, supplied, leavers).total;
    const mine = pays.filter((p) => p.dueOn.startsWith(month));
    const out = fils(mine.reduce((n, p) => n + p.total, 0n));
    const row: TickerMonth = { month, monthEnd: end, liability: t,
      change: fils(t - prev), outflow: out, payouts: mine };
    prev = t;
    return row;
  });
}
