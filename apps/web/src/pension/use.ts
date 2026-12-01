import type { GpssaRegime } from "@payroll/engine";
import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { emirateOf, recordsOf } from "../emirati/model";
import { useToast } from "../ui/Toast";
import {
  isOff,
  pensionView,
  rowOf,
  type PensionInputs,
  type PensionRow,
  type PensionSettings,
  type PensionView,
} from "./model";
import { runOfTenant } from "./source";
import {
  homeCountriesOf,
  isHomeCountry,
  pensionSettingsOf,
  type HomeCountry,
} from "./state";
import { useWords } from "./words";

/**
 * The pension (GPSSA) and DEWS (DIFC) overlay for screens, reports and
 * settlement (LEDGER 24cx). Stable API:
 *
 * - `usePension(): PensionView`: every UAE national on the run (and,
 *   with DIFC employer on, everyone else for DEWS), each with its
 *   PensionOutcome and DewsOutcome; totals over computed rows only;
 *   the run's year and month and the settings in force.
 * - `usePensionRow(employeeId): PensionRow | null`: one person's row;
 *   null when both settings are off (nothing is worked out at all) or
 *   the person is not in the view.
 * - `usePensionSteps()`: HR's steps (settings, cohort, home country),
 *   each audited with a toast.
 */

/** The nationality-derived home country, when it is one of the five. */
export const homeFromNationality = (c: string | null): HomeCountry | null =>
  isHomeCountry(c) ? c : null;

function useInputs(): PensionInputs {
  const { data, state } = useDemo();
  const { computePension, difcEmployer } = pensionSettingsOf(state);
  const em = state.emirati;
  const cohort = state.pension.cohort;
  const recorded = homeCountriesOf(state);
  const people = data.workforce.seed.people;
  const byNationality = useMemo(() => new Map(recordsOf(people, em)
    .map((r) => [r.id, r.gccCountry] as const)), [people, em]);
  return useMemo(() => ({ settings: { computePension, difcEmployer },
    emirateOf: (site) => emirateOf(em, site),
    cohortOf: (id) => cohort[id]?.cohort ?? null,
    homeCountryOf: (id) => recorded[id]?.country ??
      homeFromNationality(byNationality.get(id) ?? null) }),
  [computePension, difcEmployer, em, cohort, recorded, byNationality]);
}

export function usePension(): PensionView {
  const x = useInputs();
  return useMemo(() => {
    const run = runOfTenant();
    return pensionView(run.people, run.year, run.month, x);
  }, [x]);
}

export function usePensionRow(employeeId: string): PensionRow | null {
  const x = useInputs();
  return useMemo(() => {
    if (isOff(x.settings)) return null;
    const p = runOfTenant().people.find((y) => y.employeeId ===
      employeeId);
    const gcc = p?.gccNational === true && x.settings.computePension;
    if (p === undefined || (!p.national && !gcc &&
      !x.settings.difcEmployer)) return null;
    return rowOf(p, x);
  }, [x, employeeId]);
}

export function usePensionSteps() {
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const say = useWords();
  const by = personFor(data, state.role);
  const on = data.people.asOf;
  const may = (state.role === "hr" || state.role === "gm") &&
    !state.readOnly;
  return {
    may,
    saveSettings: (next: PensionSettings): void => {
      dispatch({ type: "pension", op: "setting", by, on, ...next });
      toast.show(say("set.saved"));
    },
    setHomeCountry: (personId: string, country: HomeCountry | null):
      void => {
      dispatch({ type: "pension", op: "homeCountry", personId, country,
        by, on });
      toast.show(say("rec.saved"));
    },
    /** Records the month's pension journal (the ledger holds the draft). */
    recordJournal: (period: string): void => {
      dispatch({ type: "pension", op: "journal", period, by, on });
    },
    setCohort: (personId: string, cohort: GpssaRegime | null): void => {
      dispatch({ type: "pension", op: "cohort", personId, cohort, by,
        on });
      toast.show(say("rec.saved"));
    },
  };
}
