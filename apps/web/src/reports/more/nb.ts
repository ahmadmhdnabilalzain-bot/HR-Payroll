import type { Fils } from "@payroll/engine";
import type { Cell } from "../../ui/templates";

/** An amount as a table cell: the report draws it through <Money/>, so
 * it is tabular, masked by Hide amounts, and a plain number in files. */
export function useTableMoney(): (f: Fils) => Cell {
  return (f) => ({ fils: f });
}
