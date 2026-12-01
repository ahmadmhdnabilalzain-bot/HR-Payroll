import type { GpssaRegime } from "@payroll/engine";
import {
  PENSION_OFF,
  type PensionSettings,
} from "@payroll/demo-data/pension-lines";
import { featureOn } from "../feature-switch/mirror";

/**
 * Pension and DEWS settings and records (LEDGER 24cx). Two company
 * settings, both OFF by default, kept as versions (newest last, nothing
 * edited in place), and the cohort HR records for each UAE national:
 * first insured before 31 October 2023 (Law 7) or on/after (Decree-Law
 * 57). Nothing here reads a clock: every action carries its date.
 */

export interface PensionSettingVersion extends PensionSettings {
  version: number;
  by: string;
  on: string;
}

export interface CohortEntry { cohort: GpssaRegime; by: string; on: string }

/** The five GCC home schemes (ISO alpha-2). */
export type HomeCountry = "BH" | "OM" | "SA" | "KW" | "QA";

export const HOME_COUNTRIES: readonly HomeCountry[] = ["BH", "OM", "SA",
  "KW", "QA"];

export const isHomeCountry = (c: string | null): c is HomeCountry =>
  c !== null && (HOME_COUNTRIES as readonly string[]).includes(c);

export interface HomeEntry { country: HomeCountry; by: string; on: string }

/** A month's pension journal prepared in the ledger (one a month). */
export interface PensionJournalRecord { period: string; by: string;
  on: string }

export interface PensionState {
  settings: PensionSettingVersion[];
  /**
   * The pension journals prepared, one per run month at most. Optional:
   * a story kept before this field existed has none.
   */
  journals?: PensionJournalRecord[];
  /** Person id to the cohort HR recorded. */
  cohort: Record<string, CohortEntry>;
  /**
   * Person id to the home country HR recorded for a GCC national.
   * Optional: a story kept before this field existed has none.
   */
  homeCountry?: Record<string, HomeEntry>;
}

export interface PensionSlice { pension: PensionState }

export const PENSION_INITIAL: PensionSlice = { pension: { settings: [],
  cohort: {}, homeCountry: {} } };

export type PensionOp =
  | { op: "setting"; by: string; on: string; computePension: boolean;
    difcEmployer: boolean }
  | { op: "cohort"; personId: string; cohort: GpssaRegime | null;
    by: string; on: string }
  | { op: "homeCountry"; personId: string; country: HomeCountry | null;
    by: string; on: string }
  | { op: "journal"; period: string; by: string; on: string };

export type PensionAction = { type: "pension" } & PensionOp;

/** The home countries HR recorded (empty for an older kept story). */
const NO_HOMES: Record<string, HomeEntry> = {};
export const homeCountriesOf = (s: PensionSlice):
  Record<string, HomeEntry> => s.pension.homeCountry ?? NO_HOMES;

/** The settings in force (both off until HR turns one on). */
export const pensionSettingsOf = (s: PensionSlice): PensionSettings => {
  const v = s.pension.settings.at(-1);
  // DIFC employer also needs the "dews" Setup switch (off by default).
  return v === undefined ? PENSION_OFF : { computePension:
    v.computePension, difcEmployer: v.difcEmployer && featureOn("dews") };
};

/** The pension journals prepared (empty for an older kept story). */
const NO_JOURNALS: PensionJournalRecord[] = [];
export const journalsOf = (s: PensionSlice): PensionJournalRecord[] =>
  s.pension.journals ?? NO_JOURNALS;

export function reducePension<S extends PensionSlice>(s: S,
  a: PensionAction): S {
  const p = s.pension;
  switch (a.op) {
    case "journal": {
      const old = journalsOf(s);
      if (old.some((j) => j.period === a.period)) return s;
      return { ...s, pension: { ...p, journals: [...old,
        { period: a.period, by: a.by, on: a.on }] } };
    }
    case "setting": return { ...s, pension: { ...p, settings: [
      ...p.settings, { version: p.settings.length + 1, by: a.by, on: a.on,
        computePension: a.computePension,
        difcEmployer: a.difcEmployer }] } };
    case "cohort": {
      const { [a.personId]: _gone, ...rest } = p.cohort;
      return { ...s, pension: { ...p, cohort: a.cohort === null ? rest
        : { ...rest, [a.personId]: { cohort: a.cohort, by: a.by,
          on: a.on } } } };
    }
    case "homeCountry": {
      const { [a.personId]: _gone, ...rest } = homeCountriesOf(s);
      return { ...s, pension: { ...p, homeCountry: a.country === null
        ? rest : { ...rest, [a.personId]: { country: a.country, by: a.by,
          on: a.on } } } };
    }
  }
}
