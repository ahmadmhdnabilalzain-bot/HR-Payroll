import { fils, mulDiv, type Fils } from "@payroll/engine";
import type { WfPerson } from "../../demo/data/intel-workforce-types";
import { yearsBetween } from "./dates";
import { intelInt, intelParam } from "./rules";

/**
 * The pay-equity simulator (spec section 4), pure. A screening view,
 * not a statistical or legal finding. Pay is measured as basic pay
 * against the middle of the person's grade band, so grade is already
 * taken out. A comparison needs five people on each side: anything
 * smaller is suppressed whole, with no figure, no cost and no count.
 * Group sizes are never put in the output, so a hidden group cannot be
 * worked back from the ones shown.
 */

export const METHOD: readonly string[] = [
  "Pay is basic pay as a share of the middle of the person's grade " +
    "band, so a person on a higher grade is not compared with a lower one.",
  "Each comparison puts one group against the rest. The raw gap is the " +
    "difference between the two groups' average positions in the band.",
  "A least-squares fit of position in the band on tenure and the latest " +
    "rating, plus a marker for the group, gives the gap that is left " +
    "when two people of equal tenure and rating are compared: the " +
    "unexplained gap. The rest of the raw gap is explained by tenure " +
    "and rating.",
  "No group under 5 people is shown: both sides of a comparison need " +
    "five or more, or the whole row is hidden.",
  "Nothing is flagged for any person and nothing changes in pay. The " +
    "cost to close a gap is a proposal for the General manager to sign " +
    "off or decline.",
];

export const NATIONALITY_NOTE = "Context, not a verdict: pay structures " +
  "for UAE nationals differ (for example the employer's pension " +
  "contribution is paid under separate rules), so a gap here is a " +
  "question to ask, not a finding.";

export interface EquityRow {
  id: string;
  label: string;
  group: string;
  versus: string;
  suppressed: boolean;
  /** Plain words when the row is hidden or cannot be worked out. */
  reason: string | null;
  rawBps: number | null;
  adjustedBps: number | null;
  explainedBps: number | null;
  highlight: boolean;
  /** Shown as context only: no cost and no proposal. */
  context: boolean;
  covariates: string[];
  costMonthly: Fils | null;
  costAnnual: Fils | null;
}

interface Row {
  p: WfPerson;
  y: number;
  tenure: number;
  rating: number;
}

/** Least squares by the normal equations; null when singular. */
export function ols(x: number[][], y: number[]): number[] | null {
  const k = x[0]?.length ?? 0;
  if (k === 0 || x.length <= k) return null;
  const a = Array.from({ length: k }, (_, i) => Array.from({ length: k + 1 },
    (_, j) => j < k ? x.reduce((s, r) => s + r[i]! * r[j]!, 0)
      : x.reduce((s, r, n) => s + r[i]! * y[n]!, 0)));
  for (let c = 0; c < k; c += 1) {
    let piv = c;
    for (let r = c + 1; r < k; r += 1) {
      if (Math.abs(a[r]![c]!) > Math.abs(a[piv]![c]!)) piv = r;
    }
    if (Math.abs(a[piv]![c]!) < 1e-9) return null;
    [a[c], a[piv]] = [a[piv]!, a[c]!];
    for (let r = 0; r < k; r += 1) {
      if (r === c) continue;
      const f = a[r]![c]! / a[c]![c]!;
      for (let j = c; j <= k; j += 1) a[r]![j]! -= f * a[c]![j]!;
    }
  }
  return a.map((r, i) => r[k]! / r[i]!);
}

const mean = (xs: number[]): number =>
  xs.reduce((s, v) => s + v, 0) / xs.length;

function rowsOf(people: readonly WfPerson[], asOf: string): Row[] {
  return people.filter((p) => p.rating !== null && p.bandMid > 0n)
    .map((p) => ({ p, rating: p.rating!,
      tenure: yearsBetween(p.joiningDate, asOf),
      y: Number(p.basicMonthly) * 10000 / Number(p.bandMid) }));
}

interface Spec {
  id: string;
  label: string;
  group: string;
  versus: string;
  inGroup: (r: Row) => boolean;
  covariates: ("tenure" | "rating")[];
  context: boolean;
}

function specs(asOf: string): Spec[] {
  const [lo, hi] = String(intelParam("payEquityTenureBands", asOf).value)
    .split(",").map(Number) as [number, number];
  const band = (id: string, label: string, f: (t: number) => boolean)
    : Spec => ({ id, label: `Tenure: ${label}`, group: label,
    versus: "all other tenure", inGroup: (r) => f(r.tenure),
    covariates: ["rating"], context: false });
  return [
    { id: "gender", label: "Gender", group: "Women", versus: "Men",
      inGroup: (r) => r.p.gender === "female",
      covariates: ["tenure", "rating"], context: false },
    { id: "nationality", label: "Nationality",
      group: "UAE nationals", versus: "Other nationalities",
      inGroup: (r) => r.p.uaeNational,
      covariates: ["tenure", "rating"], context: true },
    band("tenure-low", `under ${String(lo)} years`, (t) => t < lo),
    band("tenure-mid", `${String(lo)} to ${String(hi)} years`,
      (t) => t >= lo && t < hi),
    band("tenure-high", `over ${String(hi)} years`, (t) => t >= hi),
  ];
}

function one(spec: Spec, rows: Row[], min: number, highlightBps: number)
  : EquityRow {
  const base: EquityRow = { id: spec.id, label: spec.label,
    group: spec.group, versus: spec.versus, suppressed: false,
    reason: null, rawBps: null, adjustedBps: null, explainedBps: null,
    highlight: false, context: spec.context,
    covariates: spec.covariates.map((c) => c === "tenure" ? "tenure"
      : "latest rating"), costMonthly: null, costAnnual: null };
  const a = rows.filter(spec.inGroup);
  const b = rows.filter((r) => !spec.inGroup(r));
  if (a.length < min || b.length < min) {
    return { ...base, suppressed: true,
      reason: `Hidden: a group has fewer than ${String(min)} people.` };
  }
  const x = rows.map((r) => [1, ...spec.covariates.map((c) =>
    c === "tenure" ? r.tenure : r.rating), spec.inGroup(r) ? 1 : 0]);
  const fit = ols(x, rows.map((r) => r.y));
  if (fit === null) {
    return { ...base, reason: "Not enough variation in tenure and " +
      "rating to compare like with like." };
  }
  const raw = Math.round(mean(a.map((r) => r.y)) - mean(b.map((r) => r.y)));
  const adj = Math.round(fit[fit.length - 1]!);
  const out: EquityRow = { ...base, rawBps: raw, adjustedBps: adj,
    explainedBps: raw - adj, highlight: Math.abs(adj) >= highlightBps };
  if (!spec.context && adj < 0) {
    const monthly = a.reduce((s, r) =>
      s + mulDiv(r.p.bandMid, BigInt(-adj), 10000n, "HALF_UP"), 0n);
    return { ...out, costMonthly: fils(monthly),
      costAnnual: fils(monthly * 12n) };
  }
  return out;
}

export function equityRows(people: readonly WfPerson[], asOf: string)
  : EquityRow[] {
  const rows = rowsOf(people, asOf);
  const min = intelInt("payEquityMinGroup", asOf);
  const hi = intelInt("payEquityHighlightBps", asOf);
  return specs(asOf).map((s) => one(s, rows, min, hi));
}

export const analysedCount = (people: readonly WfPerson[]): number =>
  people.filter((p) => p.rating !== null).length;

/** Percentage points of the band midpoint, one decimal, with a sign. */
export const gapText = (bps: number): string => {
  const v = bps / 100;
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)} ` +
    "points";
};
