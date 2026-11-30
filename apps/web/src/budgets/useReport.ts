import { useEffect, useMemo } from "react";
import { useLedger } from "../ledger/sources";
import { actualsOf } from "./actuals";
import { lineKey, linesOf, missingOf, needsReason, type Line }
  from "./report";
import { noteMissing } from "./missing";
import type { Bud } from "./useBud";
import { inForce, type BudgetView } from "./world";
import { monthOf } from "./work";

export interface ReportData {
  v: BudgetView | undefined;
  lines: Line[];
  /** Lines over the threshold with no reason for this month. */
  missing: Line[];
  period: string;
}

/**
 * The signed-off budget of the as-at year against the actuals the built
 * ledger holds (suspends while the ledger's chunks load). Read only.
 */
export function useReport(bud: Bud): ReportData {
  const api = useLedger();
  const { year, month, state, payOk } = bud;
  const v = inForce(bud.w, year);
  const centres = useMemo(() => new Set(bud.ccs.map((c) => c.key)),
    [bud.ccs]);
  const act = useMemo(() => actualsOf(api.ledger.journals, year, centres),
    [api.ledger.journals, year, centres]);
  const lines = useMemo(() => linesOf(v?.cells ?? {}, act, payOk),
    [v, act, payOk]);
  const s = state.budgets;
  const missing = useMemo(() => missingOf(lines, year, month, s.settings,
    s.reasons), [lines, year, month, s.settings, s.reasons]);
  const needing = useMemo(() => lines.filter((l) => needsReason(l, month,
    s.settings)).map(lineKey), [lines, month, s.settings]);
  useEffect(() => {
    noteMissing(s, monthOf(bud.data), payOk, needing);
  }, [s, bud.data, payOk, needing]);
  return { v, lines, missing, period: monthOf(bud.data) };
}
