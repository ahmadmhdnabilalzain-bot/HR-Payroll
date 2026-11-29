import { EngineError } from "../errors";
import { LEAVE_PACKS } from "../rules/leave-pack";
import { PAYROLL_PACKS } from "../rules/payroll-pack";
import { requireParam, selectPack } from "../rules/select";
import { TIME_PACKS } from "../rules/time-pack";
import type { ParamValue, RulePack } from "../rules/types";
import { traceRule } from "../trace";
import type { TraceRule } from "../trace-types";
import { bandAt, type DayBand, type StepEnds } from "../payroll/days";

/**
 * Leave entitlements and balances for the leave types of the UAE
 * Decree-Law 33 of 2021, Articles 29 to 33. Everything is read from the
 * rule packs; the pay bands of sick and maternity leave are the very
 * steps the payslip uses (`bandAt`), so a balance and a payslip cannot
 * disagree. Engineering reading of the text, not legal advice: verify
 * with a lawyer. A company may set its own values (`LeavePolicy`); the
 * result says whose rule applies.
 */
export type LeaveKind = "annual" | "sick" | "maternity" | "parental" |
  "bereavement" | "study" | "unpaid" | "hajj";

export type LeaveDayBasis = "calendar" | "working" | "not-stated";
export type PayBand = "full" | "half" | "unpaid";

/** The company's own values, by pack key (setting, versioned by the
 * caller). A value below the law's is applied and flagged, never
 * silently kept or refused. */
export type LeavePolicy = Readonly<Record<string, ParamValue>>;

export interface LeaveBandSpan { band: PayBand; fromDay: number;
  /** Null: no end (unpaid leave by agreement). */
  toDay: number | null }

export interface LeaveRuleInfo {
  kind: LeaveKind;
  /** Days in the entitlement; null when the text sets none. */
  days: number | null;
  dayBasis: LeaveDayBasis;
  /** What the days are counted over. */
  period: "year" | "event" | "birth" | "none";
  bands: LeaveBandSpan[];
  /** Proof the text (or the product's convention) asks for. */
  proofRequired: boolean;
  proofSource: "law" | "convention" | null;
  minServiceYears: number;
  /** Who set the numbers: the law, or the company's policy. */
  whose: "law" | "company policy";
  /** Pack keys the company changed. */
  changed: string[];
  /** Keys whose company value is below the law's. */
  belowLaw: string[];
  rules: TraceRule[];
  /** Always shown with the rule. */
  verify: string;
}

export const VERIFY_NOTE = "Read from the official English text; verify " +
  "with a lawyer before relying on it.";

const num = (p: RulePack, key: string, ov?: LeavePolicy): number => {
  const v = requireParam(p, key, ov).value;
  if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0) {
    throw new EngineError("INVALID_PARAM",
      `param ${key} must be a whole number of at least 0`,
      { key, value: String(v) });
  }
  return v;
};

const flag = (p: RulePack, key: string, ov?: LeavePolicy): boolean =>
  requireParam(p, key, ov).value === true;

interface Packs { pay: RulePack; leave: RulePack; time: RulePack }

function packsOn(onDate: string): Packs {
  return { pay: selectPack(PAYROLL_PACKS, onDate),
    leave: selectPack(LEAVE_PACKS, onDate),
    time: selectPack(TIME_PACKS, onDate) };
}

const rulesOf = (p: RulePack, keys: string[], ov?: LeavePolicy):
  TraceRule[] => keys.map((k) => traceRule(requireParam(p, k, ov)));

/** Which of `keys` the company set, and which of those undercut the
 * pack. `lower` is true when a smaller number is worse for the worker. */
function audit(p: RulePack, keys: string[], ov?: LeavePolicy) {
  const changed: string[] = [];
  const belowLaw: string[] = [];
  for (const k of keys) {
    const mine = ov?.[k];
    const law = p.params[k]?.value;
    if (mine === undefined || mine === law) continue;
    changed.push(k);
    if (typeof mine === "number" && typeof law === "number" &&
      mine < law) belowLaw.push(k);
  }
  return { changed, belowLaw };
}

/** The sick pay steps, as the payslip reads them. */
export function sickEnds(pay: RulePack, ov?: LeavePolicy): StepEnds {
  const full = num(pay, "sickFullPayDays", ov);
  return { fullEnd: full, halfEnd: full + num(pay, "sickHalfPayDays", ov),
    unpaidEnd: num(pay, "sickMaxDays", ov) };
}

/** The maternity pay steps, as the payslip reads them. */
export function maternityEnds(pay: RulePack, ov?: LeavePolicy): StepEnds {
  const full = num(pay, "maternityFullPayDays", ov);
  const half = full + num(pay, "maternityHalfPayDays", ov);
  return { fullEnd: full, halfEnd: half,
    unpaidEnd: half + num(pay, "maternityUnpaidExtraDays", ov) };
}

function spans(e: StepEnds): LeaveBandSpan[] {
  const out: LeaveBandSpan[] = [];
  if (e.fullEnd > 0) out.push({ band: "full", fromDay: 1,
    toDay: e.fullEnd });
  if (e.halfEnd > e.fullEnd) out.push({ band: "half",
    fromDay: e.fullEnd + 1, toDay: e.halfEnd });
  if (e.unpaidEnd > e.halfEnd) out.push({ band: "unpaid",
    fromDay: e.halfEnd + 1, toDay: e.unpaidEnd });
  return out;
}

const SICK_KEYS = ["sickFullPayDays", "sickHalfPayDays", "sickMaxDays",
  "sickPaidInProbation"];
const MAT_KEYS = ["maternityFullPayDays", "maternityHalfPayDays",
  "maternityUnpaidExtraDays"];

function base(kind: LeaveKind, over: Partial<LeaveRuleInfo>):
  LeaveRuleInfo {
  return { kind, days: null, dayBasis: "not-stated", period: "none",
    bands: [], proofRequired: false, proofSource: null,
    minServiceYears: 0, whose: "law", changed: [], belowLaw: [],
    rules: [], verify: VERIFY_NOTE, ...over };
}

/** The rule of one leave type on a date, with the company's values. */
export function leaveRule(kind: LeaveKind, onDate: string,
  policy?: LeavePolicy): LeaveRuleInfo {
  const k = packsOn(onDate);
  const who = (p: RulePack, keys: string[]) => {
    const a = audit(p, keys, policy);
    return { ...a, whose: a.changed.length > 0
      ? "company policy" as const : "law" as const };
  };
  switch (kind) {
    case "sick": {
      const e = sickEnds(k.pay, policy);
      const proof = flag(k.leave, "leaveSickProofRequired", policy);
      return base(kind, { days: e.unpaidEnd, dayBasis: "not-stated",
        period: "year", bands: spans(e), proofRequired: proof,
        proofSource: proof ? "law" : null,
        ...who(k.pay, SICK_KEYS),
        rules: [...rulesOf(k.pay, SICK_KEYS, policy), ...rulesOf(k.leave,
          ["leaveSickProofRequired", "leaveSickNotifyBusinessDays"],
          policy)] });
    }
    case "maternity": {
      const e = maternityEnds(k.pay, policy);
      const proof = flag(k.leave, "leaveMaternityProofRequired", policy);
      return base(kind, { days: e.halfEnd, dayBasis: "calendar",
        period: "birth", bands: spans(e), proofRequired: proof,
        proofSource: proof ? "convention" : null,
        ...who(k.pay, MAT_KEYS),
        rules: [...rulesOf(k.pay, MAT_KEYS, policy), ...rulesOf(k.leave,
          ["leaveMaternityProofRequired"], policy)] });
    }
    case "annual": {
      const days = num(k.time, "timeAnnualLeaveMinDays", policy);
      return base(kind, { days, period: "year",
        bands: [{ band: "full", fromDay: 1, toDay: days }],
        ...who(k.time, ["timeAnnualLeaveMinDays"]),
        rules: rulesOf(k.time, ["timeAnnualLeaveMinDays"], policy) });
    }
    case "parental": {
      const days = num(k.leave, "leaveParentalDays", policy);
      return base(kind, { days, dayBasis: "working", period: "birth",
        bands: [{ band: "full", fromDay: 1, toDay: days }],
        proofRequired: flag(k.leave, "leaveArt32ProofRequired", policy),
        proofSource: "law",
        ...who(k.leave, ["leaveParentalDays"]),
        rules: rulesOf(k.leave, ["leaveParentalDays",
          "leaveParentalWindowMonths", "leaveArt32ProofRequired"],
        policy) });
    }
    case "bereavement": {
      const days = num(k.leave, "leaveBereavementSpouseDays", policy);
      const keys = ["leaveBereavementSpouseDays",
        "leaveBereavementKinDays"];
      return base(kind, { days, dayBasis: "calendar", period: "event",
        bands: [{ band: "full", fromDay: 1, toDay: days }],
        proofRequired: flag(k.leave, "leaveArt32ProofRequired", policy),
        proofSource: "law", ...who(k.leave, keys),
        rules: rulesOf(k.leave, [...keys, "leaveArt32ProofRequired"],
          policy) });
    }
    case "study": {
      const days = num(k.leave, "leaveStudyDays", policy);
      const keys = ["leaveStudyDays", "leaveStudyMinServiceYears"];
      return base(kind, { days, dayBasis: "working", period: "year",
        bands: [{ band: "full", fromDay: 1, toDay: days }],
        proofRequired: flag(k.leave, "leaveArt32ProofRequired", policy),
        proofSource: "law",
        minServiceYears: num(k.leave, "leaveStudyMinServiceYears", policy),
        ...who(k.leave, keys),
        rules: rulesOf(k.leave, [...keys, "leaveArt32ProofRequired"],
          policy) });
    }
    case "unpaid":
      return base(kind, { bands: [{ band: "unpaid", fromDay: 1,
        toDay: null }], rules: rulesOf(k.leave,
        ["leaveUnpaidNeedsEmployer"], policy) });
    case "hajj":
      // Not in the text read: no days, no band, company policy only.
      return base(kind, { whose: "company policy" });
  }
}

/** The pack value of Art 32(1)(a) for a relative other than a spouse. */
export function bereavementKinDays(onDate: string, policy?: LeavePolicy):
  number {
  return num(packsOn(onDate).leave, "leaveBereavementKinDays", policy);
}

export type NextBand = DayBand | "probation";

export interface BalanceQuery {
  kind: LeaveKind;
  /** Days of this leave already used in the leave year. */
  usedDays: number;
  /** The day whose pay band is wanted (the next day to be taken). */
  nextDate: string;
  /** Sick days up to this date are unpaid and not counted. */
  probationEndDate: string | null;
  policy?: LeavePolicy;
}

export interface LeaveBalance {
  kind: LeaveKind;
  entitlementDays: number | null;
  usedDays: number;
  remainingDays: number | null;
  /** The ordinal of the next day (used + 1). */
  nextDay: number;
  nextBand: NextBand;
  /** Days left on the next day's band, counting it; null when open. */
  daysLeftInBand: number | null;
  rule: LeaveRuleInfo;
}

function ends(kind: LeaveKind, onDate: string, policy?: LeavePolicy):
  StepEnds | null {
  const k = packsOn(onDate);
  if (kind === "sick") return sickEnds(k.pay, policy);
  if (kind === "maternity") return maternityEnds(k.pay, policy);
  const rule = leaveRule(kind, onDate, policy);
  if (rule.days === null) return null;
  return { fullEnd: rule.days, halfEnd: rule.days, unpaidEnd: rule.days };
}

/** Used, remaining and the pay band the next day falls into. */
export function leaveBalance(q: BalanceQuery): LeaveBalance {
  if (!Number.isSafeInteger(q.usedDays) || q.usedDays < 0) {
    throw new EngineError("INVALID_HALVES",
      "usedDays must be a whole number of at least 0",
      { usedDays: String(q.usedDays) });
  }
  const rule = leaveRule(q.kind, q.nextDate, q.policy);
  const e = ends(q.kind, q.nextDate, q.policy);
  const nextDay = q.usedDays + 1;
  const probation = q.kind === "sick" && q.probationEndDate !== null &&
    q.nextDate <= q.probationEndDate &&
    !flag(packsOn(q.nextDate).pay, "sickPaidInProbation", q.policy);
  if (e === null) {
    // Unpaid by agreement or not in the text: no entitlement to count.
    return { kind: q.kind, entitlementDays: null, usedDays: q.usedDays,
      remainingDays: null, nextDay, nextBand: "unpaid",
      daysLeftInBand: null, rule };
  }
  const band = bandAt(nextDay, e);
  const stepEnd = band === "full" ? e.fullEnd : band === "half"
    ? e.halfEnd : band === "unpaid" ? e.unpaidEnd : 0;
  // For the single-band types "unpaid" cannot happen before "beyond".
  return { kind: q.kind, entitlementDays: rule.days,
    usedDays: q.usedDays,
    remainingDays: Math.max(0, (rule.days ?? 0) - q.usedDays), nextDay,
    nextBand: probation ? "probation" : band,
    daysLeftInBand: band === "beyond" ? null : stepEnd - q.usedDays,
    rule };
}
