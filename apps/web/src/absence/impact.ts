import type { Absence, Fils } from "@payroll/engine";
import { HOLD_WORDS, heldOutIds } from "../payfx/hold";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import { payPolicyOf } from "../hrflags/state";
import type { DemoState } from "../demo/state";
import { requestRows } from "../demo/time-off";
import { itemHref } from "../item/href";
import { unpaidSickByMisconduct } from "../warnings/sick";
import { unexplainedToday, itemIdOf, type Unexplained } from "./detect";
import type { AbsenceFx, BasePerson } from "./engine";
import { dayPolicyOf } from "./classify";
import { datesOf, kindOfType, payDates, usedDays } from "./rules";
import type { AbsenceKind } from "./state";

/**
 * The pay impact notice (24bb): everyone whose pay in the run before
 * release is below their full month, with the reason and the days. One
 * selector builds the rows; the counts, the lists and the Home panel
 * all read it, so they cannot disagree. The figures come from the
 * engine (absence/engine.ts); this file only chooses and orders.
 */
export type ReasonCode = "unpaid-leave" | "sick-half" | "sick-unpaid" |
  "maternity-half" | "maternity-unpaid" | "unauthorised" | "deduction" |
  "hold" | "not-in-file" | "joined" | "left" | "proof-awaited" |
  "unexplained";

export interface Evidence {
  /** Catalogue key under `absence.ev`. */
  kind: "record" | "proof" | "clock" | "person" | "request" | "hold";
  href: string;
}

export interface Reason {
  code: ReasonCode;
  /** Days, or 0 where days do not apply. */
  days: number;
  /** Words for the catalogue's variables (a date, a line label). */
  vars: Record<string, string>;
  evidence: Evidence[];
}

export interface ImpactRow {
  employeeId: string;
  name: string;
  reasons: Reason[];
  /** Full month net less this month's net, from the engine; null when
   * the person has no payslip in the run (a reason with no amount). */
  short: Fils | null;
  /** True while a decision is still open for this person. */
  decide: boolean;
}

export interface PayImpact {
  rows: ImpactRow[];
  /** Unexplained absences still open: decide before release. */
  decideFirst: Unexplained[];
  /** Counts by reason, from the rows. */
  byReason: Partial<Record<ReasonCode, number>>;
}

const pad = (n: number): string => String(n).padStart(2, "0");

/** Records and booked session requests that cost pay, as engine
 * absences inside the run's month. An unauthorised (unjustified) day
 * costs pay only when the company's policy says so (24cg,
 * `payroll.payUnjustifiedAbsence`, off by default): until then it is a
 * red flag for HR and appears in no pay figure. */
export function sessionAbsences(d: DemoData, s: DemoState, id: string,
  year: number, month: number, baseSick: ReadonlySet<string> = new Set()):
  { absences: Absence[];
  unauthorised: Set<string>; awaiting: Set<string> } {
  const from = `${year}-${pad(month)}-01`;
  const to = `${year}-${pad(month)}-${pad(new Date(Date.UTC(year, month,
    0)).getUTCDate())}`;
  const inMonth = (iso: string): boolean => iso >= from && iso <= to;
  const payUnjust = payPolicyOf(s).payUnjustified;
  const abs: Absence[] = [];
  const unauth = new Set<string>();
  const wait = new Set<string>();
  const push = (kind: AbsenceKind, start: string, end: string,
    awaiting = false): void => {
    // Sick or maternity days whose proof has not come are unpaid for
    // now; the proof gives them their band (a decision for HR).
    if (kind === "unauthorised" && !payUnjust) return;
    const e = awaiting ? "unpaid" : kind === "sick" ? "sick"
      : kind === "maternity" ? "maternity" : kind === "unpaid" ||
        kind === "unauthorised" ? "unpaid" : null;
    if (e === null) return;
    for (const date of kind === "maternity" ? datesOf(start, end)
      : payDates(start, end)) {
      if (!inMonth(date)) continue;
      abs.push({ date, kind: e });
      if (kind === "unauthorised") unauth.add(date);
      if (awaiting) wait.add(date);
    }
  };
  for (const r of s.absences) {
    if (!r.voided && r.employeeId === id) push(r.kind, r.startDate,
      r.endDate, r.proofNeeded && r.proof === null &&
        (r.kind === "sick" || r.kind === "maternity"));
  }
  for (const r of requestRows(d, s)) {
    if (r.isNew && r.state === "booked" && r.employeeId === id) {
      const k = kindOfType(r.leaveTypeId);
      if (k === "sick" || k === "maternity" || k === "unpaid") {
        push(k, r.startDate, r.endDate);
      }
    }
  }
  // Task 36: sick days an ER case has signed off as unpaid for
  // misconduct (DL 33/2021 Art 31(4), ER Art 20) are unpaid days. Only
  // dates that are sick days in this month (here, or in the run's own
  // payslip: `baseSick`) convert; a voided or edited record never
  // leaves a phantom unpaid day. No case exists in the sample story.
  const bad = unpaidSickByMisconduct(s, id, `${year}-${pad(month)}`);
  const sickHere = new Set(abs.filter((a) => a.kind === "sick")
    .map((a) => a.date));
  const hit = bad.filter((x) => sickHere.has(x) || baseSick.has(x));
  if (hit.length > 0) {
    const kept = abs.filter((a) => !(a.kind === "sick" &&
      hit.includes(a.date)));
    for (const date of hit) kept.push({ date, kind: "unpaid" });
    return { absences: kept, unauthorised: unauth, awaiting: wait };
  }
  return { absences: abs, unauthorised: unauth, awaiting: wait };
}

function reasonsOf(p: BasePerson, unauth: ReadonlySet<string>,
  wait: ReadonlySet<string>, y: number, m: number, id: string,
  unjustDays: number): Reason[] {
  const out: Reason[] = [];
  const mine = hrefOf("absence", "person", id);
  const person = { kind: "person" as const, href: hrefOf("people", id) };
  const clock = { kind: "clock" as const,
    href: hrefOf("time-off", "register", id) };
  const unpaidDates = p.input.absences.filter((a) => a.kind === "unpaid");
  const nUnauth = unpaidDates.filter((a) => unauth.has(a.date)).length;
  const nWait = unpaidDates.filter((a) => wait.has(a.date)).length;
  const nUnpaid = unpaidDates.length - nUnauth - nWait;
  if (nWait > 0) out.push({ code: "proof-awaited", days: nWait, vars: {},
    evidence: [{ kind: "record", href: mine }, clock, person] });
  if (nUnpaid > 0) out.push({ code: "unpaid-leave", days: nUnpaid,
    vars: {}, evidence: [{ kind: "request", href: hrefOf("time-off") },
      clock, person] });
  if (nUnauth > 0) out.push({ code: "unauthorised", days: nUnauth,
    vars: { n: String(unjustDays) }, evidence: [{ kind: "record", href: mine },
      clock, person] });
  const sick = p.sick;
  if (sick !== null) {
    const rec = { kind: "record" as const, href: mine };
    if (sick.halfPay > 0) out.push({ code: "sick-half",
      days: sick.halfPay, vars: {}, evidence: [rec,
        { kind: "proof", href: mine }, clock] });
    const un = sick.unpaid + sick.beyond + sick.probation;
    if (un > 0) out.push({ code: "sick-unpaid", days: un,
      vars: { probation: String(sick.probation) },
      evidence: [rec, { kind: "proof", href: mine },
        clock] });
  }
  const mat = p.maternity;
  if (mat !== null) {
    const rec = { kind: "record" as const, href: mine };
    if (mat.halfPay > 0) out.push({ code: "maternity-half",
      days: mat.halfPay, vars: {}, evidence: [rec] });
    const un = mat.unpaid + mat.beyond;
    if (un > 0) out.push({ code: "maternity-unpaid", days: un, vars: {},
      evidence: [rec] });
  }
  for (const l of p.slip.deductions) {
    if (l.kind === "gpssa") continue;
    out.push({ code: "deduction", days: 0, vars: { what: l.label },
      evidence: [person] });
  }
  const first = `${y}-${pad(m)}-01`;
  const last = `${y}-${pad(m)}-${pad(new Date(Date.UTC(y, m, 0))
    .getUTCDate())}`;
  if (p.slip.payStart > first) out.push({ code: "joined", days: 0,
    vars: { date: p.slip.payStart }, evidence: [person] });
  if (p.slip.payEnd < last) out.push({ code: "left", days: 0,
    vars: { date: p.slip.payEnd }, evidence: [person] });
  return out;
}

/** The notice for the run in the store, as of the demo's today. */
export function payImpact(fx: AbsenceFx, d: DemoData, s: DemoState):
  PayImpact {
  const rows: ImpactRow[] = [];
  const open = unexplainedToday(d, s);
  const holds = new Map(s.salaryHolds.filter((h) =>
    heldOutIds(d, s).includes(h.employeeId)).map((h) =>
    [h.employeeId, h.reason]));
  const ids = new Set<string>([...fx.people.keys(),
    ...open.map((u) => u.employeeId)]);
  for (const id of ids) {
    const base = fx.people.get(id);
    const name = d.people.person(id)?.name.en ?? id;
    const reasons: Reason[] = [];
    let short: Fils | null = null;
    if (base !== undefined) {
      const ses = sessionAbsences(d, s, id, fx.year, fx.month,
        new Set(base.input.absences.filter((a) => a.kind === "sick")
          .map((a) => a.date)));
      const from = `${fx.year}-${pad(fx.month)}-01`;
      const live = ses.absences.length === 0 ? base
        : fx.withAbsences(id, ses.absences, usedDays(d, s, id, "sick",
          from), usedDays(d, s, id, "maternity", from)) ?? base;
      reasons.push(...reasonsOf(live, ses.unauthorised, ses.awaiting,
        fx.year, fx.month, id, dayPolicyOf(s).unjustifiedDays));
      const gap = live.fullSlip.net - live.slip.net;
      short = (gap > 0n ? gap : 0n) as Fils;
      const held = d.people.payslip(id)?.held ?? null;
      if (held !== null && !held.startsWith(HOLD_WORDS)) {
        reasons.push({ code: "not-in-file", days: 0, vars: {},
          evidence: [{ kind: "person", href: hrefOf("people", id) }] });
      }
    }
    const why = holds.get(id);
    if (why !== undefined) reasons.push({ code: "hold", days: 0,
      vars: { reason: why }, evidence: [{ kind: "hold",
        href: hrefOf("pay-run", "gate", "holds") }] });
    const u = open.find((x) => x.employeeId === id);
    if (u !== undefined) reasons.push({ code: "unexplained", days: 1,
      vars: {}, evidence: [{ kind: "person",
        href: itemHref("absence", itemIdOf(u)) },
      { kind: "clock", href: hrefOf("time-off", "register", id) }] });
    if (reasons.length === 0) continue;
    rows.push({ employeeId: id, name, reasons, short,
      decide: u !== undefined });
  }
  rows.sort((a, b) => Number(b.decide) - Number(a.decide) ||
    a.name.localeCompare(b.name));
  const byReason: Partial<Record<ReasonCode, number>> = {};
  for (const r of rows) {
    for (const c of new Set(r.reasons.map((x) => x.code))) {
      byReason[c] = (byReason[c] ?? 0) + 1;
    }
  }
  return { rows, decideFirst: open, byReason };
}
