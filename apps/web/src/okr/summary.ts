import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { atRisk } from "./select";
import { okrView, viewerOf, visibleView } from "./store";

/**
 * One line for the chairman's Company status board: open key results
 * of company and department objectives at risk, out of all open ones.
 * Personal objectives are never counted for the chairman (the
 * visibility rule drops them before this counts).
 */
export function okrBoard(d: DemoData, s: DemoState): { atRisk: number;
  total: number; objectives: number } {
  const v = visibleView(okrView(d, s), viewerOf(d, s));
  const open = v.krs.filter((k) => v.cycle(k.cycleId)?.state === "open");
  return { atRisk: atRisk(open).length, total: open.length,
    objectives: v.objs.filter((o) => o.level === "company").length };
}
