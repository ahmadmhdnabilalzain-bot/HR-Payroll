import { fils, type Fils, type GpssaRegime, type Payslip,
  type PayslipInput } from "@payroll/engine";
import {
  gccOutcome,
  type GccOutcome,
} from "@payroll/demo-data/gcc-lines";
import {
  dewsOutcome,
  pensionOutcome,
  type DewsOutcome,
  type PensionOutcome,
  type PensionSettings,
} from "@payroll/demo-data/pension-lines";

export type { DewsOutcome, GccOutcome, PensionOutcome, PensionSettings };

/**
 * Pension (GPSSA) and DEWS (DIFC) for the run in the store, worked out
 * on demand on top of the static demo run, the way absence/impact.ts
 * does for unjustified absence. Pure: no React, no clock, no store.
 * With both settings off every outcome is "off" and every total is 0,
 * so no screen and no headline figure moves.
 */

/** One person on the run as the model reads them. */
export interface RunPerson {
  employeeId: string;
  name: { en: string; ar: string };
  /** The site key (`hq-abu-dhabi`), as the Emirati records use it. */
  site: string;
  national: boolean;
  /** A GCC national (worker class `gcc-national`). */
  gccNational: boolean;
  input: PayslipInput;
  /** The run's payslip, made without pension. */
  payslip: Payslip;
}

export interface PensionRow {
  employeeId: string;
  name: { en: string; ar: string };
  site: string;
  /** Emirate code of the site, or null when not recorded. */
  emirate: string | null;
  /** The cohort HR recorded, or null. */
  cohort: GpssaRegime | null;
  national: boolean;
  gccNational: boolean;
  /** The home scheme's country in force (recorded or by nationality). */
  homeCountry: string | null;
  pension: PensionOutcome;
  dews: DewsOutcome;
  /** The home-scheme lines, beside the run; never part of its net. */
  gcc: GccOutcome;
}

/** Sums over computed rows only; a not-computed row adds nothing. */
export interface PensionTotals {
  employee: Fils;
  employerPayable: Fils;
  govSupport: Fils;
  dews: Fils;
  /** Rows whose pension is computed. */
  pensionComputed: number;
  /** Rows whose DEWS is computed. */
  dewsComputed: number;
  /** GCC home-scheme sums over computed rows, apart from the above. */
  gccEmployer: Fils;
  gccEmployee: Fils;
  gccComputed: number;
}

export interface PensionView {
  settings: PensionSettings;
  year: number;
  month: number;
  /** UAE nationals always; GCC nationals with Compute pension on;
   * everyone else only when DIFC employer. */
  rows: PensionRow[];
  totals: PensionTotals;
}

export interface PensionInputs {
  settings: PensionSettings;
  emirateOf(site: string): string | null;
  cohortOf(employeeId: string): GpssaRegime | null;
  /** The home country in force for a person; absent means none. */
  homeCountryOf?(employeeId: string): string | null;
}

export const ZERO_TOTALS: PensionTotals = { employee: fils(0n),
  employerPayable: fils(0n), govSupport: fils(0n), dews: fils(0n),
  pensionComputed: 0, dewsComputed: 0, gccEmployer: fils(0n),
  gccEmployee: fils(0n), gccComputed: 0 };

/** One person's row. */
export function rowOf(p: RunPerson, x: PensionInputs): PensionRow {
  const emirate = x.emirateOf(p.site);
  const cohort = x.cohortOf(p.employeeId);
  const homeCountry = x.homeCountryOf?.(p.employeeId) ?? null;
  return { employeeId: p.employeeId, name: p.name, site: p.site, emirate,
    cohort, national: p.national, gccNational: p.gccNational, homeCountry,
    gcc: gccOutcome(p.input, { settings: x.settings, emirate,
      homeCountry }),
    pension: pensionOutcome(p.input, p.payslip, { settings: x.settings,
      emirate, cohort }),
    dews: dewsOutcome(p.input, x.settings) };
}

export function totalsOf(rows: readonly PensionRow[]): PensionTotals {
  let t = ZERO_TOTALS;
  for (const r of rows) {
    const p = r.pension;
    if (p.status === "computed") t = { ...t,
      employee: fils(t.employee + p.employee),
      employerPayable: fils(t.employerPayable + p.employerPayable),
      govSupport: fils(t.govSupport + p.govSupport),
      pensionComputed: t.pensionComputed + 1 };
    if (r.gcc.status === "computed") t = { ...t,
      gccEmployer: fils(t.gccEmployer + r.gcc.result.employer),
      gccEmployee: fils(t.gccEmployee + r.gcc.result.employee),
      gccComputed: t.gccComputed + 1 };
    if (r.dews.status === "computed") t = { ...t,
      dews: fils(t.dews + r.dews.result.amount),
      dewsComputed: t.dewsComputed + 1 };
  }
  return t;
}

/** The whole run: rows in run order, and their totals. */
export function pensionView(people: readonly RunPerson[], year: number,
  month: number, x: PensionInputs): PensionView {
  const rows = people.filter((p) => p.national ||
    x.settings.difcEmployer || (p.gccNational && x.settings.computePension))
    .map((p) => rowOf(p, x));
  return { settings: x.settings, year, month, rows,
    totals: totalsOf(rows) };
}

/** Both settings off: nothing to work out for anyone. */
export const isOff = (s: PensionSettings): boolean =>
  !s.computePension && !s.difcEmployer;
