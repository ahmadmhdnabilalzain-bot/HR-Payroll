import {
  computeGccContribution,
  fils,
  type Fils,
  type GccResult,
  type PayslipInput,
  type TraceLine,
} from "@payroll/engine";
import {
  ABU_DHABI,
  REASON_ABU_DHABI,
  type PensionSettings,
  type Words,
} from "./pension-lines";

/**
 * GCC nationals' pension for the pay run (UAE-015), "as we read it"
 * from the engine's GCC rule pack. It sits beside the run: it is worked
 * out on top of it, shown as separate lines, and never changes the
 * run's gross, net or file figures. Behind the same `Compute pension`
 * setting (off by default). A line the sources do not settle stays
 * "Not computed" with its reason; nothing is a silent zero, and nothing
 * here claims an authority accepts a figure.
 */

export const REASON_NO_HOME: Words = {
  en: "Not computed: this person's home country is not recorded, and " +
    "it decides which home scheme applies.",
  // NEEDS NATIVE REVIEW
  ar: "غير محسوب: لم يُسجَّل البلد الأصلي لهذا الشخص، وهو يحدد نظام " +
    "التأمين الأصلي المنطبق.",
};

/** The engine's reason is English only; the Arabic is generic. */
export const REASON_GCC_ENGINE = (why: string | null): Words => ({
  en: why === null || why === "" ? "Not computed: the home scheme's " +
    "rules were not found in a form we can use." : why.startsWith(
    "Not computed") ? why : `Not computed: ${why}`,
  // NEEDS NATIVE REVIEW
  ar: "غير محسوب: لم نجد قواعد نظام التأمين الأصلي بصيغة نستطيع " +
    "اعتمادها.",
});

export type GccOutcome =
  | { status: "off" }
  | { status: "not-applicable" }
  | { status: "not-computed"; reason: Words }
  | { status: "computed"; result: GccResult; trace: TraceLine[] };

export interface GccContext {
  settings: PensionSettings;
  /** The emirate code of the person's site, or null (not recorded). */
  emirate: string | null;
  /** ISO alpha-2 of the home scheme, or null (not recorded). */
  homeCountry: string | null;
}

/** What the engine needs about one month, apart from any person. */
export interface GccFacts {
  year: number;
  month: number;
  monthlyBasic: Fils;
  monthlyWage: Fils;
  /** Contract allowances, which Bahrain's base adds to the basic. */
  fixedAllowance: Fils;
}

/** The home-scheme figures for given facts, or why not. */
export function gccFor(f: GccFacts, ctx: GccContext): GccOutcome {
  if (ctx.homeCountry === null) {
    return { status: "not-computed", reason: REASON_NO_HOME };
  }
  const r = computeGccContribution({ year: f.year, month: f.month,
    country: ctx.homeCountry, monthlyBasic: f.monthlyBasic,
    monthlyWage: f.monthlyWage, fixedAllowance: f.fixedAllowance });
  if (r.value.status === "not-computed") {
    return { status: "not-computed",
      reason: REASON_GCC_ENGINE(r.value.reason) };
  }
  return { status: "computed", result: r.value, trace: r.trace };
}

const sum = (xs: { monthly: Fils }[]): Fils =>
  fils(xs.reduce((s, a) => s + a.monthly, 0n));

/** One GCC national's month beside the run, or why it is not worked out. */
export function gccOutcome(input: PayslipInput, ctx: GccContext):
  GccOutcome {
  if (!ctx.settings.computePension) return { status: "off" };
  const e = input.employee;
  if (e.workerClass !== "gcc-national") return { status: "not-applicable" };
  if (ctx.emirate === ABU_DHABI) {
    return { status: "not-computed", reason: REASON_ABU_DHABI };
  }
  return gccFor({ year: input.year, month: input.month,
    monthlyBasic: e.basicMonthly,
    monthlyWage: fils(e.basicMonthly + sum(e.allowances)),
    fixedAllowance: sum(e.allowances) }, ctx);
}
