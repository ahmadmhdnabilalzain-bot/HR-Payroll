import { useEffect, useMemo } from "react";
import { useLedger } from "../ledger/sources";
import { actualsOf } from "./actuals";
import { askedLines, lineKey, linesOf, missingOf, neededKeys,
  type Line } from "./report";
import { noteMissing } from "./missing";
import type { Bud } from "./useBud";
import { inForce, type BudgetView } from "./world";
import { monthOf } from "./work";

export interface ReportData {
  v: BudgetView | undefined;
  lines: Line[];
  /** Lines over the threshold with no reason for this month. */
  missing: Line[];
  /** "cost centre|account" of every line over the threshold (a reason
   * given or not), on what was posted in the demo. */
  needing: string[];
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
  // Reasons are asked for what was posted in the demo, not for the
  // sample company's seeded history (the demo opening journals, G2).
  const asked = useMemo(() => askedLines(v?.cells ?? {},
    api.ledger.journals, year, centres, payOk),
  [v, api.ledger.journals, year, centres, payOk]);
  const s = state.budgets;
  const missing = useMemo(() => {
    const keys = new Set(missingOf(asked, year, month, s.settings,
      s.reasons).map(lineKey));
    return lines.filter((l) => keys.has(lineKey(l)));
  }, [lines, asked, year, month, s.settings, s.reasons]);
  const needing = useMemo(() => neededKeys(asked, month, s.settings),
    [asked, month, s.settings]);
  useEffect(() => {
    noteMissing(s, monthOf(bud.data), payOk, needing);
  }, [s, bud.data, payOk, needing]);
  return { v, lines, missing, needing, period: monthOf(bud.data) };
}
