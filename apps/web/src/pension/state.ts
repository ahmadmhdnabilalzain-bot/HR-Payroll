import type { GpssaRegime } from "@payroll/engine";
import {
  PENSION_OFF,
  type PensionSettings,
} from "@payroll/demo-data/pension-lines";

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

export interface PensionState {
  settings: PensionSettingVersion[];
  /** Person id to the cohort HR recorded. */
  cohort: Record<string, CohortEntry>;
}

export interface PensionSlice { pension: PensionState }

export const PENSION_INITIAL: PensionSlice = { pension: { settings: [],
  cohort: {} } };

export type PensionOp =
  | { op: "setting"; by: string; on: string; computePension: boolean;
    difcEmployer: boolean }
  | { op: "cohort"; personId: string; cohort: GpssaRegime | null;
    by: string; on: string };

export type PensionAction = { type: "pension" } & PensionOp;

/** The settings in force (both off until HR turns one on). */
export const pensionSettingsOf = (s: PensionSlice): PensionSettings => {
  const v = s.pension.settings.at(-1);
  return v === undefined ? PENSION_OFF : { computePension:
    v.computePension, difcEmployer: v.difcEmployer };
};

export function reducePension<S extends PensionSlice>(s: S,
  a: PensionAction): S {
  const p = s.pension;
  switch (a.op) {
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
  }
}
