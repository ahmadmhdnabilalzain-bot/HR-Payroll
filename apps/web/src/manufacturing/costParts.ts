import type { Costs } from "./costExplain";
import type { Closed } from "./model";
import type { WordKey } from "./words";

export interface CostRow { key: WordKey; std: number; act: number;
  var: number }

/** The three cost rows: the standard of the good units, the actual and
 * the gap. A closed order shows the variance as it was booked; a live
 * one carries scrap in the material row, as the close does. */
export function costRows(c: Costs, closed: Closed | null): CostRow[] {
  const std = (n: number): number => c.good * n;
  return [
    { key: "ord.cost.material", std: std(c.std.material),
      act: c.act.material, var: closed === null
        ? c.v.materialUsage + c.v.scrapLoss : closed.materialUsage },
    { key: "ord.cost.conversion",
      std: std(c.std.labour + c.std.overhead),
      act: c.act.labour + c.act.overhead,
      var: closed === null ? c.v.conversion : closed.conversion },
    { key: "ord.cost.sub", std: std(c.std.subcontract),
      act: c.act.subcontract, var: closed === null
        ? c.v.subcontract : closed.subcontract }];
}
