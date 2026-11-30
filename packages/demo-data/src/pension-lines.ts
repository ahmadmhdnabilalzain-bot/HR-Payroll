import {
  calculatePayslip,
  computeDews,
  computeDifcGratuity,
  DEFAULT_PAYROLL_PACKS,
  EngineError,
  expectedFixingMonth,
  fils,
  type DewsResult,
  type DifcGratuityResult,
  type Fils,
  type GpssaRegime,
  type Payslip,
  type PayslipInput,
  type TraceLine,
} from "@payroll/engine";

/**
 * Pension (GPSSA) and DEWS (DIFC) for the pay run, "as we read it" from
 * the sources in docs/research/2026-11-30-pension-dews-sources.md.
 * Both are behind company settings that are OFF by default, so the
 * default story never changes. A line whose rule source is unconfirmed
 * stays "Not computed" with its reason; nothing here is ever a silent
 * zero, and nothing claims an authority accepts a figure.
 */

export interface PensionSettings {
  /** `payroll.computePension`: off by default. */
  computePension: boolean;
  /** `company.difcEmployer`: off by default. */
  difcEmployer: boolean;
}

export const PENSION_OFF: PensionSettings = { computePension: false,
  difcEmployer: false };

export interface Words { en: string; ar: string }

/** Abu Dhabi: the Abu Dhabi Pension Fund, whose rates are unconfirmed. */
export const REASON_ABU_DHABI: Words = {
  en: "Not computed: employees in Abu Dhabi are covered by the Abu " +
    "Dhabi Pension Fund, whose rates were not found on an official " +
    "page (GPSSA news, 26 Aug 2024; u.ae).",
  // NEEDS NATIVE REVIEW
  ar: "غير محسوب: العاملون في أبوظبي يشملهم صندوق أبوظبي للمعاشات، " +
    "ولم نجد نسبه في صفحة رسمية (أخبار الهيئة، 26 أغسطس 2024؛ u.ae).",
};

export const REASON_NO_EMIRATE: Words = {
  en: "Not computed: the employer's emirate for this site is not " +
    "recorded, so the fund cannot be told.",
  ar: "غير محسوب: لم تُسجَّل إمارة صاحب العمل لهذا الموقع، فلا يمكن " +
    "تحديد الصندوق.",
};

export const REASON_NO_COHORT: Words = {
  en: "Not computed: whether this person was first insured before 31 " +
    "October 2023 is not recorded, and it decides between 5% and 11% " +
    "(GPSSA news, 26 Aug 2024).",
  ar: "غير محسوب: لم يُسجَّل هل أُمِّن على الشخص قبل 31 أكتوبر 2023، " +
    "وهو يحدد بين 5% و11% (أخبار الهيئة، 26 أغسطس 2024).",
};

export const REASON_ENGINE = (why: string): Words => ({
  en: `Not computed: ${why}.`,
  ar: "غير محسوب: لم تكتمل المدخلات اللازمة للاحتساب.",
});

export type PensionOutcome =
  | { status: "off" }
  | { status: "not-applicable" }
  | { status: "not-computed"; reason: Words }
  | { status: "computed"; regime: GpssaRegime; slip: Payslip;
    trace: TraceLine[]; salary: Fils; employee: Fils;
    employerGross: Fils; govSupport: Fils; employerPayable: Fils;
    netBefore: Fils; netAfter: Fils };

export interface PensionContext {
  settings: PensionSettings;
  /** The emirate code of the person's site, or null (not recorded). */
  emirate: string | null;
  /** First insured before 31 Oct 2023 (law7-1999) or after, or null. */
  cohort: GpssaRegime | null;
}

const num = (xs: { monthly: Fils }[]): Fils =>
  fils(xs.reduce((s, a) => s + a.monthly, 0n));

/** Capital emirate code used by the Emirati records. */
export const ABU_DHABI = "AD";

/** One UAE national's month with pension, or why it is not computed. */
export function pensionOutcome(input: PayslipInput, before: Payslip,
  ctx: PensionContext): PensionOutcome {
  if (!ctx.settings.computePension) return { status: "off" };
  if (input.employee.workerClass !== "uae-national") {
    return { status: "not-applicable" };
  }
  if (ctx.emirate === null) {
    return { status: "not-computed", reason: REASON_NO_EMIRATE };
  }
  if (ctx.emirate === ABU_DHABI) {
    return { status: "not-computed", reason: REASON_ABU_DHABI };
  }
  if (ctx.cohort === null) {
    return { status: "not-computed", reason: REASON_NO_COHORT };
  }
  const e = input.employee;
  try {
    const r = calculatePayslip({ ...input, employee: { ...e, gpssa: {
      regime: ctx.cohort,
      fixingMonth: expectedFixingMonth(e.joiningDate, input.year),
      fixingBasic: e.basicMonthly, fixingAllowances: num(e.allowances),
      arrears: fils(0n) } } }, DEFAULT_PAYROLL_PACKS);
    const find = (id: string): Fils => {
      const l = r.trace.find((x) => x.id === id);
      return fils(BigInt(l?.result ?? "0"));
    };
    return { status: "computed", regime: ctx.cohort, slip: r.value,
      trace: r.trace, salary: find("gpssa.salary"),
      employee: find("gpssa.employee-share"),
      employerGross: find("gpssa.employer-gross"),
      govSupport: find("gpssa.gov-support"),
      employerPayable: find("employer.gpssa"),
      netBefore: before.net, netAfter: r.value.net };
  } catch (err) {
    if (err instanceof EngineError) {
      return { status: "not-computed", reason: REASON_ENGINE(err.message) };
    }
    throw err;
  }
}

export type DewsOutcome =
  | { status: "off" }
  | { status: "computed"; result: DewsResult; trace: TraceLine[] }
  | { status: "not-computed"; reason: string; trace: TraceLine[] };

/** One employee's DEWS employer contribution for a DIFC employer. */
export function dewsOutcome(input: PayslipInput,
  settings: PensionSettings): DewsOutcome {
  if (!settings.difcEmployer) return { status: "off" };
  const e = input.employee;
  const wc = e.workerClass;
  const worker = wc === "uae-national" ? "uae-national"
    : wc === "gcc-national" ? "gcc-national" : "expat";
  const r = computeDews({ year: input.year, month: input.month, worker,
    joiningDate: e.joiningDate, leavingDate: e.leavingDate,
    monthlyBasic: e.basicMonthly,
    monthlyWage: fils(e.basicMonthly + num(e.allowances)) });
  if (r.value.status === "not-computed") {
    return { status: "not-computed", reason: r.value.reason ?? "",
      trace: r.trace };
  }
  return { status: "computed", result: r.value, trace: r.trace };
}

export interface DifcExit {
  gratuity: DifcGratuityResult;
  trace: TraceLine[];
}

/**
 * The settlement for a DIFC employer: gratuity only for service before
 * 1 February 2020 (Art 66(1)-(3)); later service is the DEWS plan.
 */
export function difcExit(input: PayslipInput, terminationDate: string,
  settings: PensionSettings): DifcExit | null {
  if (!settings.difcEmployer) return null;
  const e = input.employee;
  if (e.workerClass !== "expat-full-time") return null;
  const r = computeDifcGratuity({ joiningDate: e.joiningDate,
    terminationDate, monthlyBasic: e.basicMonthly,
    monthlyWage: fils(e.basicMonthly + num(e.allowances)) });
  return { gratuity: r.value, trace: r.trace };
}
