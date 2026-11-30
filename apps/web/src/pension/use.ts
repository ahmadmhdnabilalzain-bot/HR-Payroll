import type { GpssaRegime } from "@payroll/engine";
import type { PensionSettings } from "@payroll/demo-data/pension-lines";
import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { emirateOf } from "../emirati/model";
import { useToast } from "../ui/Toast";
import {
  isOff,
  pensionView,
  rowOf,
  type PensionInputs,
  type PensionRow,
  type PensionView,
} from "./model";
import { runOfTenant } from "./source";
import { pensionSettingsOf } from "./state";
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
 * - `usePensionSteps()`: HR's two steps, each audited with a toast.
 */

function useInputs(): PensionInputs {
  const { state } = useDemo();
  const { computePension, difcEmployer } = pensionSettingsOf(state);
  const em = state.emirati;
  const cohort = state.pension.cohort;
  return useMemo(() => ({ settings: { computePension, difcEmployer },
    emirateOf: (site) => emirateOf(em, site),
    cohortOf: (id) => cohort[id]?.cohort ?? null }),
  [computePension, difcEmployer, em, cohort]);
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
    if (p === undefined || (!p.national && !x.settings.difcEmployer)) {
      return null;
    }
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
    setCohort: (personId: string, cohort: GpssaRegime | null): void => {
      dispatch({ type: "pension", op: "cohort", personId, cohort, by,
        on });
      toast.show(say("rec.saved"));
    },
  };
}
