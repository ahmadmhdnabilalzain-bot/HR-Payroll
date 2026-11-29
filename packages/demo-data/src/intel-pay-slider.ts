import {
  calculateGratuity,
  addDays,
  fils,
  GRATUITY_PACKS,
  mulDiv,
  PAYROLL_PACKS,
  requireParam,
  selectPack,
  type Fils,
} from "@payroll/engine";
import { AS_OF } from "./calendar";
import { tickerLeaveValue } from "./intel-pay-liability";
import type { DemoEmployee } from "./types";

/**
 * Compensation slider (docs/specs/2026-11-29-intel-pay.md, section 5).
 * Trade cash for leave days, an allowance in kind, a higher family
 * medical tier or an education stipend, with the total cost to the
 * company held constant to the fil. The consequences are worked out
 * first from the engine; the result is a PROPOSAL. Contract terms
 * cannot be changed one-sidedly, so it needs the employee's agreement
 * and sign-off. Nothing here is read by the pay run.
 */

export type BenefitKind = "leave" | "allowance" | "medical" | "education";

export interface Benefit {
  id: string;
  label: string;
  kind: BenefitKind;
  /** What one step of the slider is. */
  unit: string;
  max: number;
  /** Cost to the company per month for one unit; null for leave days,
   * which are valued at the person's own day rate. */
  perUnitMonthly: Fils | null;
  /** Company data: where the cost came from. */
  source: string;
  /** Left for a person to fill; VAT on staff benefits is not modelled. */
  vatTreatment: string | null;
}

export const BENEFIT_SOURCE = "Demo sample, set by the company";

/** The tenant's benefit catalogue: DATA, edited by the company. */
export const BENEFIT_CATALOGUE: readonly Benefit[] = [
  { id: "leave-extra", label: "Extra leave days above the contract",
    kind: "leave", unit: "day a year", max: 10, perUnitMonthly: null,
    source: "Valued at the person's own day rate (basic pay / 30)",
    vatTreatment: null },
  { id: "allowance-car", label: "Parking and fuel allowance in kind",
    kind: "allowance", unit: "step of AED 200 a month", max: 5,
    perUnitMonthly: fils(20000n), source: BENEFIT_SOURCE,
    vatTreatment: null },
  { id: "medical-tier", label: "Family medical cover, higher tier",
    kind: "medical", unit: "tier above the basic policy", max: 2,
    perUnitMonthly: fils(45000n), source: BENEFIT_SOURCE,
    vatTreatment: null },
  { id: "education", label: "Education stipend",
    kind: "education", unit: "step of AED 500 a month", max: 6,
    perUnitMonthly: fils(50000n), source: BENEFIT_SOURCE,
    vatTreatment: null },
];

/** Never offered: statutory or mandatory items stay locked. */
export const LOCKED_ITEMS: readonly { label: string; why: string }[] = [
  { label: "Statutory annual leave", why: "Set by the labour law; swapping " +
    "it for cash or another benefit was not found in the text read." },
  { label: "Notice period and end-of-service gratuity",
    why: "Statutory; the gratuity is worked out on the basic wage." },
  { label: "The basic health policy for the employee and family",
    why: "In Abu Dhabi the employer carries it; only a higher tier can " +
      "be traded." },
];

export type TakeFrom = "allowances" | "basic";

export interface PackageNow { basic: Fils; allowances: Fils; cash: Fils }

export const packageOf = (e: DemoEmployee): PackageNow => {
  const allowances = fils(e.allowances.reduce((n, a) => n + a.monthly, 0n));
  return { basic: e.basicMonthly, allowances,
    cash: fils(e.basicMonthly + allowances) };
};

/** Monthly value of one choice for one person. */
export function monthlyValue(e: DemoEmployee, b: Benefit, qty: number)
  : Fils {
  if (qty <= 0) return fils(0n);
  if (b.kind === "leave") {
    // Day rate x days a year, spread over the 12 months.
    const perYear = tickerLeaveValue(e.basicMonthly, qty * 2, AS_OF);
    return mulDiv(perYear, 1n, 12n, "HALF_UP");
  }
  return fils(b.perUnitMonthly! * BigInt(qty));
}

export interface Consequence { label: string; before: string; after: string;
  note: string }

export interface RuleRead { key: string; value: string; status: string;
  source: string; moves: string }

export interface SliderResult {
  feasible: boolean;
  reason: string | null;
  traded: Fils;
  basicBefore: Fils; basicAfter: Fils;
  allowancesBefore: Fils; allowancesAfter: Fils;
  benefits: Fils;
  ctcBefore: Fils; ctcAfter: Fils;
  wageBefore: Fils; wageAfter: Fils;
  gratuityNow: { before: Fils | null; after: Fils | null; note: string };
  gratuityFive: { before: Fils | null; after: Fils | null; note: string };
  leaveDayBefore: Fils; leaveDayAfter: Fils;
  rules: RuleRead[];
  contract: string[];
  lines: { label: string; monthly: Fils }[];
}

const MAX_BASIC_SHARE = 90n;

function gratuityAt(e: DemoEmployee, basic: Fils, date: string)
  : Fils | null {
  try {
    const g = calculateGratuity({ joiningDate: e.joiningDate,
      lastWorkingDate: date, unpaidLeaveDays: 0, lastBasicMonthly: basic,
      workerClass: e.workerClass }, GRATUITY_PACKS).value;
    return g.outcome === "paid" ? g.amount : null;
  } catch {
    return null;
  }
}

const why = (e: DemoEmployee, v: Fils | null): string =>
  v !== null ? "From the engine." : e.workerClass === "uae-national"
    ? "Not applicable: UAE nationals' end of service is under the pension " +
      "law." : "Not yet eligible, or not supported for this worker class.";

/** The whole proposal's maths, from the engine, before anything is saved. */
export function sliderResult(e: DemoEmployee,
  choices: Readonly<Record<string, number>>, takeFrom: TakeFrom,
  today: string = AS_OF): SliderResult {
  const now = packageOf(e);
  const lines = BENEFIT_CATALOGUE.map((b) => ({ label: b.label,
    monthly: monthlyValue(e, b, choices[b.id] ?? 0) }))
    .filter((l) => l.monthly > 0n);
  const benefits = fils(lines.reduce((n, l) => n + l.monthly, 0n));
  const room = takeFrom === "allowances"
    ? fils(now.allowances + now.basic * MAX_BASIC_SHARE / 100n)
    : fils(now.basic * MAX_BASIC_SHARE / 100n + now.allowances);
  const feasible = benefits <= room;
  let basicAfter = now.basic;
  let allowAfter = now.allowances;
  if (feasible) {
    let left = benefits;
    const order: ("allowances" | "basic")[] = takeFrom === "allowances"
      ? ["allowances", "basic"] : ["basic", "allowances"];
    for (const part of order) {
      const have = part === "basic" ? basicAfter : allowAfter;
      const cap = part === "basic" ? now.basic * MAX_BASIC_SHARE / 100n
        : have;
      const take = left < cap ? left : cap;
      if (part === "basic") basicAfter = fils(basicAfter - take);
      else allowAfter = fils(allowAfter - take);
      left = fils(left - take);
    }
  }
  const five = addDays(today, 365 * 5);
  const pack = selectPack(PAYROLL_PACKS, today);
  const gpack = selectPack(GRATUITY_PACKS, today);
  const read = (p: typeof pack, key: string, moves: string): RuleRead => {
    const r = requireParam(p, key);
    return { key, value: String(r.value), status: r.status,
      source: r.source === null ? "unsourced" : r.source.note, moves };
  };
  const wageB = now.cash;
  const wageA = fils(basicAfter + allowAfter);
  const gNowB = gratuityAt(e, now.basic, today);
  const gNowA = gratuityAt(e, basicAfter, today);
  const g5B = gratuityAt(e, now.basic, five);
  const g5A = gratuityAt(e, basicAfter, five);
  const traded = fils(now.cash - wageA);
  const parts: string[] = [];
  if (basicAfter !== now.basic) parts.push(`Basic salary: from AED ${
    String(now.basic / 100n)} to AED ${String(basicAfter / 100n)} a month.`);
  if (allowAfter !== now.allowances) parts.push(`Cash allowances: from AED ${
    String(now.allowances / 100n)} to AED ${String(allowAfter / 100n)} ` +
    "a month.");
  for (const b of BENEFIT_CATALOGUE) {
    const q = choices[b.id] ?? 0;
    if (q > 0) parts.push(`${b.label}: ${String(q)} ${b.unit}.`);
  }
  return { feasible,
    reason: feasible ? null : "The cash given up would leave less than 10 " +
      "percent of the basic salary. Lower one of the sliders.",
    traded, basicBefore: now.basic, basicAfter,
    allowancesBefore: now.allowances, allowancesAfter: allowAfter,
    benefits, ctcBefore: now.cash,
    ctcAfter: fils(basicAfter + allowAfter + (feasible ? benefits : 0n)),
    wageBefore: wageB, wageAfter: wageA,
    gratuityNow: { before: gNowB, after: gNowA, note: why(e, gNowB) },
    gratuityFive: { before: g5B, after: g5A, note: why(e, g5B) },
    leaveDayBefore: tickerLeaveValue(now.basic, 2, today),
    leaveDayAfter: tickerLeaveValue(basicAfter, 2, today),
    rules: [
      read(gpack, "basicWageOnly", "Gratuity uses the basic wage only: " +
        "moving value out of basic lowers it."),
      read(gpack, "leavePayBase", "Unused leave is paid on the basic wage."),
      read(pack, "restDayWageBase", "Rest-day and overtime pay use the " +
        "wage: basic plus cash allowances."),
      read(pack, "paidLeaveBase", "Paid leave uses the wage."),
      read(pack, "encashInServiceBase", "Leave paid in cash while in " +
        "service uses the wage."),
      read(pack, "deductionCapBase", "Deduction caps are worked out on " +
        "the earned wage."),
    ],
    contract: parts.length === 0 ? [] : [...parts,
      "Total cost to the company is unchanged. The amendment takes effect " +
      "only when the employee has agreed in writing."],
    lines };
}

export const SLIDER_NOTES: readonly string[] = [
  "The rule pack has no rule that limits how pay is split between basic " +
    "and allowances; the GPSSA base question is not settled in the text " +
    "read. The rules shown are the ones that choose which base a payment " +
    "uses.",
  "Converting a statutory benefit to leave or cash was not found in the " +
    "labour texts read, so statutory items are locked.",
  "VAT on staff goods and services is not modelled; the catalogue has a " +
    "field for a person to fill.",
  "A proposal is not a contract change: it needs the employee's written " +
    "agreement and sign-off, and the pay run never reads it.",
];
