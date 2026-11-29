import {
  calculateNotice,
  calculateSettlement,
  EMPLOYMENT_PACKS,
  EngineError,
  fils,
  formatAed,
  GRATUITY_PACKS,
  mulDiv,
  type ExitKind,
  type Fils,
  type NoticeResult,
  type ResolvedParam,
  type SettlementResult,
  type TraceLine,
} from "@payroll/engine";
import type { SourceStatus } from "../../components/explain";
import type { WfPerson } from "../../demo/data/intel-workforce-types";
import { addBusinessDays, dayText } from "./dates";
import {
  citationOf,
  enginePayroll,
  engineEmployment,
  engineTime,
  intelParam,
  statusOf,
  weakest,
} from "./rules";

/**
 * The labour-law what-if (spec section 1). Every figure is the
 * engine's own: notice from `calculateNotice`, end of service from
 * `calculateSettlement`, caps from the engine payroll pack. What the
 * engine does not hold (Art 47 cap, pay in lieu, the dispute route) is
 * read from this module's pack and carries that pack's status. There
 * is no forecast of any outcome: a route and a checklist only.
 */

export interface Evidence {
  writtenNotice: boolean;
  agreementWritten: boolean;
  reasonRecorded: boolean;
  investigationRecorded: boolean;
  nonObjectionRef: string;
  cbuaeNotified: boolean;
  exitInterviewBooked: boolean;
}

export const NO_EVIDENCE: Evidence = { writtenNotice: false,
  agreementWritten: false, reasonRecorded: false,
  investigationRecorded: false, nonObjectionRef: "", cbuaeNotified: false,
  exitInterviewBooked: false };

export type DeductionKind = "overpayment" | "violation" | "damage" |
  "court-debt" | "other";

export interface DeductionEntry { kind: DeductionKind; amount: Fils }

export interface EndInput {
  kind: ExitKind;
  noticeGivenDate: string;
  agreedNoticeDays: number | null;
  payInLieu: boolean;
  deductions: DeductionEntry[];
  claimOverride: Fils | null;
  complaintScenario: boolean;
  evidence: Evidence;
}

export interface ContractInput {
  newBasic: Fils | null;
  hoursPerDay: number | null;
  daysPerWeek: number | null;
  evidence: Evidence;
}

export interface Ctx {
  asOf: string;
  regulatedRolesOn: boolean;
  unusedLeaveDays(personId: string, last: string): number;
}

export interface Figure {
  id: string;
  label: string;
  /** An amount in fils, or null when the figure is text or a date. */
  money: Fils | null;
  text: string;
  status: SourceStatus;
  /** The rule behind it, in plain words. */
  citation: string;
  note: string | null;
}

export type CheckState = "entered" | "missing" | "required" | "info" |
  "blocked";

export interface CheckItem {
  id: string;
  text: string;
  state: CheckState;
  status: SourceStatus;
  citation: string;
  /** True for a step only an authorised individual has. */
  regulated: boolean;
}

export interface WhatIfOut {
  mode: "end" | "contract";
  figures: Figure[];
  checklist: CheckItem[];
  /** Plain reasons a figure could not be worked out. */
  reasons: string[];
  missing: number;
  /** False while a required regulator reference is not entered. */
  canConfirmDate: boolean;
  notice: NoticeResult | null;
  settlement: SettlementResult | null;
  trace: TraceLine[];
}

export const EXIT_WORDS: Record<ExitKind, string> = {
  resignation: "Resignation by the worker",
  termination: "Termination by the employer, with notice",
  "summary-dismissal": "Dismissal without notice (Art 44)",
  "worker-exit-without-notice": "Worker leaves without notice (Art 45)",
  "probation-employer-termination": "Employer ends probation",
  "probation-leave-state": "Worker leaves the State in probation",
  "probation-new-employer": "Worker joins another employer in probation",
};

/** The exit kinds that fit where the person is on the notice date. */
export function kindsFor(p: WfPerson, noticeGiven: string): ExitKind[] {
  const inProbation = p.probationEndDate !== null &&
    noticeGiven <= p.probationEndDate;
  return inProbation
    ? ["probation-employer-termination", "probation-leave-state",
      "probation-new-employer", "summary-dismissal"]
    : ["termination", "resignation", "summary-dismissal",
      "worker-exit-without-notice"];
}

export const defaultKind = (p: WfPerson, noticeGiven: string): ExitKind =>
  kindsFor(p, noticeGiven)[0]!;

const TERMINATING: readonly ExitKind[] = ["termination",
  "summary-dismissal", "probation-employer-termination"];

export const plainReason = (e: unknown): string =>
  e instanceof EngineError ? e.message : "This could not be worked out.";

const fig = (id: string, label: string, money: Fils | null, text: string,
  rules: readonly ResolvedParam[], note: string | null = null): Figure =>
  ({ id, label, money, text, status: weakest(rules),
    citation: rules.length === 0 ? "No rule needed"
      : rules.map(citationOf).join("; "), note });

const money = (v: Fils): string => formatAed(v);

function capOf(kind: DeductionKind, wage: Fils, day: string): {
  cap: Fils; rules: ResolvedParam[] } {
  const mode = enginePayroll("capRoundingMode", day);
  const div = enginePayroll("dailyDivisor", day);
  const pct = (key: string): { cap: Fils; rules: ResolvedParam[] } => {
    const p = enginePayroll(key, day);
    return { cap: mulDiv(wage, BigInt(p.value as number), 10000n,
      "DOWN"), rules: [p, mode] };
  };
  const days = (key: string): { cap: Fils; rules: ResolvedParam[] } => {
    const p = enginePayroll(key, day);
    return { cap: mulDiv(wage, BigInt(p.value as number),
      BigInt(div.value as number), "DOWN"), rules: [p, div, mode] };
  };
  switch (kind) {
    case "overpayment": return pct("overpaymentCapBps");
    case "court-debt": return pct("courtDebtCapBps");
    case "damage": return days("damageCapDays");
    case "violation": {
      const a = pct("violationCapBps");
      const b = days("violationCapDays");
      return a.cap < b.cap ? a : { cap: b.cap,
        rules: [...b.rules, ...a.rules] };
    }
    case "other": return pct("deductionOverallCapBps");
  }
}

export const DEDUCTION_WORDS: Record<DeductionKind, string> = {
  overpayment: "Recovery of an overpayment (Art 25(1)(b))",
  violation: "Deduction for a violation (Art 25(1)(f))",
  damage: "Deduction for damage (Art 25(1)(h))",
  "court-debt": "Court-ordered debt (Art 25(1)(g))",
  other: "Other deduction (overall cap only)",
};

function deductionFigures(p: WfPerson, input: EndInput, wage: Fils,
  day: string): Figure[] {
  const out: Figure[] = [];
  const overall = capOf("other", wage, day);
  out.push(fig("cap.overall", "Overall deduction cap, one month",
    overall.cap, "of the wage", overall.rules,
    "No month's deductions may pass this share of the wage."));
  let total = 0n;
  for (const [i, d] of input.deductions.entries()) {
    const c = capOf(d.kind, wage, day);
    total += d.amount;
    const over = d.amount > c.cap;
    out.push(fig(`ded.${String(i)}`, DEDUCTION_WORDS[d.kind], d.amount,
      over ? `Over its cap by ${money(fils(d.amount - c.cap))}`
        : `Within its cap of ${money(c.cap)}`, c.rules));
  }
  if (input.deductions.length > 0) {
    const over = fils(total) > overall.cap;
    out.push(fig("ded.total", "Deductions together", fils(total),
      over ? `Over the overall cap by ${money(fils(total - overall.cap))}`
        : `Within the overall cap of ${money(overall.cap)}`,
      overall.rules));
  }
  return out;
}

interface Core {
  notice: NoticeResult | null;
  settlement: SettlementResult | null;
  figures: Figure[];
  reasons: string[];
  trace: TraceLine[];
}

function core(p: WfPerson, input: EndInput, ctx: Ctx): Core {
  const reasons: string[] = [];
  const figures: Figure[] = [];
  const trace: TraceLine[] = [];
  const inProbation = p.probationEndDate !== null &&
    input.noticeGivenDate <= p.probationEndDate;
  let notice: NoticeResult | null = null;
  try {
    const n = calculateNotice({ kind: input.kind,
      joiningDate: p.joiningDate, noticeGivenDate: input.noticeGivenDate,
      probationEndDate: p.probationEndDate,
      contractNoticeDays: input.kind === "resignation" ||
        input.kind === "termination" ? p.contractNoticeDays : null,
      agreedNoticeDays: input.agreedNoticeDays }, EMPLOYMENT_PACKS);
    notice = n.value;
    trace.push(...n.trace);
    const day = input.noticeGivenDate;
    const days = engineEmployment("empNoticeMinDays", day);
    figures.push(fig("notice.days", "Notice period", null,
      `${String(notice.noticeDays)} days`, [days],
      inProbation ? "In probation" : null));
    figures.push(fig("notice.last", "Last working date", null,
      dayText(notice.lastWorkingDate), [engineEmployment(
        "empNoticeStartRule", day)]));
    figures.push(fig("notice.due", "Final dues due by", null,
      dayText(notice.settlementDueDate), [engineEmployment(
        "empSettlementDueDays", day)],
      "Art 53: 14 days from the end of the contract (our reading of " +
      "the trigger: the last working date)"));
  } catch (e) {
    reasons.push(plainReason(e));
  }
  if (notice === null) return { notice, settlement: null, figures,
    reasons, trace };
  let settlement: SettlementResult | null = null;
  try {
    const last = notice.lastWorkingDate;
    const leave = ctx.unusedLeaveDays(p.id, last);
    const s = calculateSettlement({ gratuity: { joiningDate: p.joiningDate,
      lastWorkingDate: last, unpaidLeaveDays: 0,
      lastBasicMonthly: p.basicMonthly, workerClass: p.workerClass },
    unusedLeaveDays: leave }, GRATUITY_PACKS);
    settlement = s.value;
    trace.push(...s.trace);
    const paid = s.value.outcome === "paid";
    const of = (pre: string) => s.trace.filter((l) =>
      l.id.startsWith(pre)).flatMap((l) => l.rules);
    const pack = GRATUITY_PACKS[0]!;
    const cite = `Engine gratuity rule pack ${pack.version}, as in the ` +
      "working";
    const tfig = (id: string, label: string, m: Fils, t: string,
      rs: readonly { status: string }[], note: string | null): Figure =>
      ({ id, label, money: m, text: t, note, citation: cite,
        status: weakest(rs.length === 0 ? [{ status: "convention" }]
          : rs as { status: ResolvedParam["status"] }[]) });
    figures.push(tfig("eos.gratuity", "End-of-service gratuity",
      s.value.gratuity, paid ? "Gratuity of the Labour Law"
        : s.value.reason, of("gratuity"), null));
    figures.push(tfig("eos.leave", "Unused leave pay", s.value.leavePay,
      `${String(leave)} whole days, rounded down`, of("leave"), null));
    figures.push(tfig("eos.total", "Computed total", s.value.total,
      "Gratuity plus leave pay", s.trace.flatMap((l) => l.rules),
      "Leaves out notice pay, deductions and other dues"));
  } catch (e) {
    reasons.push(plainReason(e));
  }
  return { notice, settlement, figures, reasons, trace };
}

function checklistEnd(p: WfPerson, input: EndInput, ctx: Ctx,
  c: Core): CheckItem[] {
  const day = input.noticeGivenDate;
  const ev = input.evidence;
  const art43 = engineEmployment("empNoticeMinDays", day);
  const art53 = engineEmployment("empSettlementDueDays", day);
  const lapse = intelParam("deductionLapseMonths", day);
  const item = (id: string, text: string, state: CheckState,
    rule: ResolvedParam, regulated = false): CheckItem =>
    ({ id, text, state, status: statusOf(rule),
      citation: citationOf(rule), regulated });
  const out: CheckItem[] = [];
  const worked = input.kind === "resignation" || input.kind === "termination";
  if (worked) {
    out.push(item("written", "Notice given in writing, " +
      `${String(p.contractNoticeDays)} days in the contract (30 to 90 ` +
      "allowed)", ev.writtenNotice ? "entered" : "missing", art43));
  }
  if (c.notice?.flags.includes("reduced-by-agreement") === true) {
    out.push(item("agreed", "Written agreement to the shorter notice",
      ev.agreementWritten ? "entered" : "missing", art43));
  }
  if (TERMINATING.includes(input.kind)) {
    out.push(item("reason", "Reason for ending the contract recorded " +
      "in writing", ev.reasonRecorded ? "entered" : "missing", art43));
  }
  if (input.kind === "summary-dismissal") {
    out.push(item("investigation", "Written investigation and the " +
      "ground under Art 44 recorded", ev.investigationRecorded
      ? "entered" : "missing", art43));
  }
  if (c.notice?.flags.includes("job-search-day") === true) {
    out.push(item("search", "One unpaid working day a week to look for " +
      "work during notice (Art 43(5))", "required", art43));
  }
  if (c.notice !== null) {
    out.push(item("dues", `Final dues paid by ${dayText(
      c.notice.settlementDueDate)} (Art 53)`, "required", art53));
  }
  out.push(item("lapse", `Deductions from final pay only within ${
    String(lapse.value)} months of the date due, unless agreed ` +
    "(Executive Regulation Art 29)", "info", lapse));
  if (ctx.regulatedRolesOn && p.regulated === "authorised") {
    out.push(...regulatedItems(p, input, c, day));
  }
  return out;
}

function regulatedItems(p: WfPerson, input: EndInput, c: Core,
  day: string): CheckItem[] {
  const five = intelParam("fpResignationNoticeBusinessDays", day);
  const ev = input.evidence;
  const item = (id: string, text: string, state: CheckState)
    : CheckItem => ({ id, text, state, status: statusOf(five),
    citation: "CBUAE Fitness and Propriety Regulation C 4/2024",
    regulated: true });
  const out: CheckItem[] = [];
  void p;
  if (TERMINATING.includes(input.kind)) {
    out.push(item("fp.4.11", "CBUAE non-objection obtained before the " +
      "termination, dismissal or removal of an authorised individual " +
      "(Art 4.11)", ev.nonObjectionRef.trim() === "" ? "blocked"
      : "entered"));
    out.push(item("fp.4.12", "For serious misconduct the route in Art " +
      "4.12 applies, with immediate notice to the CBUAE", "info"));
  }
  if (input.kind === "resignation" ||
    input.kind === "probation-leave-state") {
    const due = addBusinessDays(input.noticeGivenDate,
      Number(five.value));
    out.push(item("fp.10.4", `Notify the CBUAE of the resignation by ${
      dayText(due)}, no later than ${String(five.value)} business days ` +
      "(Art 10.4)", ev.cbuaeNotified ? "entered" : "missing"));
    out.push(item("fp.10.5", "Hold and document an exit interview, kept " +
      "for the CBUAE on request (Art 10.5)", ev.exitInterviewBooked
      ? "entered" : "missing"));
  }
  void c;
  return out;
}

/** The what-if for ending a contract. */
export function simulateEnd(p: WfPerson, input: EndInput, ctx: Ctx)
  : WhatIfOut {
  const c = core(p, input, ctx);
  const figures = [...c.figures];
  const day = input.noticeGivenDate;
  const wage = p.monthlyWage;
  if (c.notice !== null && input.payInLieu && c.notice.noticeDays > 0) {
    const div = intelParam("noticePayDivisor", day);
    const amount = mulDiv(wage, BigInt(c.notice.noticeDays),
      BigInt(div.value as number), "HALF_UP");
    figures.push(fig("notice.pay", "Pay in lieu of notice", amount,
      `${String(c.notice.noticeDays)} days of the monthly wage`, [div],
      "The engine does not compute notice pay; this is our reading"));
  }
  figures.push(...deductionFigures(p, input, wage, day));
  if (c.notice !== null) {
    const limit = intelParam("ministryLimitFils", day);
    const lieu = figures.find((f) => f.id === "notice.pay")?.money ?? 0n;
    const claim = input.claimOverride ??
      fils((c.settlement?.total ?? 0n) + lieu);
    const ministry = claim <= BigInt(limit.value as number);
    figures.push(fig("route", "Route if the dues are disputed", claim,
      ministry ? "The Ministry decides (claim up to AED 50,000)"
        : "Referred to the court after the amicable step (claim above " +
          "AED 50,000)", [limit],
      "A route under Art 54, not a forecast of any result"));
  }
  if (input.complaintScenario) {
    const months = intelParam("compensationCapMonths", day);
    const basis = intelParam("compensationWageBasis", day);
    figures.push(fig("compensation", "Most a court could award if the " +
      "dismissal was for a proven serious complaint or case",
    mulDiv(wage, BigInt(months.value as number), 1n, "DOWN"),
    "Art 47: three months of the last wage; applies only to a dismissal " +
    "for a serious complaint to the Ministry or a case against the " +
    "employer that is proven true", [months, basis],
    "Gratuity and warning allowance are not affected (Art 47(3))"));
  }
  const checklist = checklistEnd(p, input, ctx, c);
  const missing = checklist.filter((x) => x.state === "missing" ||
    x.state === "blocked").length;
  const canConfirmDate = !checklist.some((x) => x.id === "fp.4.11" &&
    x.state === "blocked");
  return { mode: "end", figures, checklist, reasons: c.reasons, missing,
    canConfirmDate, notice: c.notice, settlement: c.settlement,
    trace: c.trace };
}

/** The what-if for changing pay or hours. */
export function simulateContract(p: WfPerson, input: ContractInput,
  ctx: Ctx): WhatIfOut {
  const day = ctx.asOf;
  const reasons: string[] = [];
  const figures: Figure[] = [];
  const trace: TraceLine[] = [];
  const newBasic = input.newBasic ?? p.basicMonthly;
  const newWage = fils(p.monthlyWage - p.basicMonthly + newBasic);
  const rules = [enginePayroll("dailyDivisor", day)];
  figures.push(fig("wage.now", "Monthly wage now", p.monthlyWage,
    "Basic pay plus allowances", []));
  figures.push(fig("wage.new", "Monthly wage after the change", newWage,
    newBasic === p.basicMonthly ? "Basic pay unchanged"
      : `Basic pay ${money(p.basicMonthly)} to ${money(newBasic)}`, []));
  const gratuityAt = (basic: Fils): SettlementResult | null => {
    try {
      const s = calculateSettlement({ gratuity: {
        joiningDate: p.joiningDate, lastWorkingDate: day,
        unpaidLeaveDays: 0, lastBasicMonthly: basic,
        workerClass: p.workerClass },
      unusedLeaveDays: ctx.unusedLeaveDays(p.id, day) }, GRATUITY_PACKS);
      trace.push(...s.trace);
      return s.value;
    } catch (e) {
      reasons.push(plainReason(e));
      return null;
    }
  };
  const before = gratuityAt(p.basicMonthly);
  const after = gratuityAt(newBasic);
  if (before !== null && after !== null) {
    const paid = after.outcome === "paid";
    figures.push(fig("eos.before", "End of service if the person left " +
      "today, now", before.total, "Gratuity plus leave pay", rules));
    figures.push(fig("eos.after", "End of service if the person left " +
      "today, after the change", after.total, paid
      ? "Gratuity and leave pay use basic pay, so both move with it"
      : after.reason, rules));
    figures.push(fig("eos.delta", "Change in the end-of-service " +
      "liability", fils(after.total - before.total), "After less now",
    rules));
  }
  const overall = capOf("other", newWage, day);
  figures.push(fig("cap.overall", "Overall deduction cap at the new wage",
    overall.cap, "of the new wage", overall.rules));
  const checklist: CheckItem[] = [];
  const ev = input.evidence;
  const dMin = engineTime("timeMaxNormalMinutesPerDay", day);
  const wMin = engineTime("timeMaxNormalMinutesPerWeek", day);
  if (input.hoursPerDay !== null && input.daysPerWeek !== null) {
    const daily = Math.round(input.hoursPerDay * 60);
    const weekly = daily * input.daysPerWeek;
    const over = daily > Number(dMin.value) || weekly > Number(wMin.value);
    figures.push(fig("hours", "Normal hours after the change", null,
      `${String(input.hoursPerDay)} h a day, ${String(
        input.hoursPerDay * input.daysPerWeek)} h a week; limit ${
        String(Number(dMin.value) / 60)} h and ${String(
        Number(wMin.value) / 60)} h`, [dMin, wMin],
      over ? "Over the limit for normal hours: the extra is overtime"
        : null));
    checklist.push({ id: "hours", text: over
      ? "Hours are over the normal limit (Art 17): plan overtime pay " +
        "or reduce them" : "Hours are within the normal limit (Art 17)",
    state: over ? "missing" : "entered", status: statusOf(dMin),
    citation: citationOf(dMin), regulated: false });
  }
  const conv = intelParam("compensationWageBasis", day);
  checklist.push({ id: "agree", text: "The employee's written agreement " +
    "to the change (product rule, LEDGER 24j; the article is not read " +
    "in this repo's research)", state: ev.agreementWritten ? "entered"
    : "missing", status: statusOf(conv),
  citation: "Product ruling", regulated: false });
  checklist.push({ id: "revision", text: "Record the change as a pay " +
    "revision with its effective date", state: "required",
  status: statusOf(conv), citation: "Product ruling", regulated: false });
  const missing = checklist.filter((x) => x.state === "missing").length;
  return { mode: "contract", figures, checklist, reasons, missing,
    canConfirmDate: true, notice: null, settlement: after, trace };
}
