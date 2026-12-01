import { fils } from "@payroll/engine";
import type { Cell } from "../lib/csv";
import type { Explanation } from "../components/explain/types";
import { sumRow } from "./calc";
import { working, type Part } from "./explain";
import type { Row } from "./model";
import { figOfMany, pctText, type Fig, type Line } from "./report";
import type { Bud } from "./useBud";
import { MONTH_KEYS } from "./words";

/** One row of Budget against actual: a cost centre, or an account. */
export interface RowData {
  id: string;
  name: string;
  income: boolean;
  budget: Row;
  actual: readonly number[];
  fig: Fig;
  masked: boolean;
  /** The last cell: reasons missing (a count) or a line's reason state. */
  last: string;
  href: string | undefined;
}

const m = (n: number): Cell => ({ fils: fils(BigInt(n)) });
const sm = (n: number): Cell => ({ fils: fils(BigInt(n)), signed: true });

/** The row as table cells; a restricted pay line carries no figure. */
export function cellsOf(r: RowData, bud: Bud): Cell[] {
  const { say } = bud;
  if (r.masked) return [r.name, "", "", "", "", "", "", "",
    say("act.restricted")];
  const f = r.fig;
  // No actual yet: the budget is shown, never a variance against nil.
  if (f.reading === "none") return [r.name, m(f.budgetYtd), m(0), "", "",
    say("rd.none"), "", m(f.forecast), r.last];
  return [r.name, m(f.budgetYtd), m(f.actualYtd), sm(f.varYtd),
    pctText(f.bpsYtd), say(`rd.${f.reading}`), sm(f.varMtd),
    m(f.forecast), r.last];
}

export const rowOf = (id: string, name: string, income: boolean,
  ls: readonly Line[], month: number, last: string,
  href: string | undefined): RowData => {
  const live = ls.filter((l) => !l.masked);
  const budget = Array.from({ length: 12 }, (_, i) =>
    live.reduce((a, l) => a + (l.budget[i] ?? 0), 0));
  const actual = Array.from({ length: 12 }, (_, i) =>
    live.reduce((a, l) => a + (l.actual[i] ?? 0), 0));
  return { id, name, income, budget, actual, masked: ls.length > 0 &&
    live.length === 0, fig: figOfMany(live, income, month), last,
  href };
};

const months = (bud: Bud, r: readonly number[], to: number,
  from = 0): Part[] => r.slice(0, to + 1).flatMap((n, i) => i < from ? []
  : [{ text: bud.say(MONTH_KEYS[i]!), fils: n, op: "add" as const }]);

/** The working behind a money cell (columns 1, 2, 3, 6 and 7). */
export function explainFor(bud: Bud, r: RowData, col: number,
  month: number): Explanation | undefined {
  if (r.masked || ![1, 2, 3, 6, 7].includes(col)) return undefined;
  const { say } = bud;
  const f = r.fig;
  // No actual yet: only the budget and the forecast have a working.
  if (f.reading === "none" && [2, 3, 6].includes(col)) return undefined;
  const from = f.from ?? 0;
  const pair = (b: number, a: number): Part[] => r.income
    ? [{ text: say("ex.actual"), fils: a, op: "add" },
      { text: say("ex.budget"), fils: b, op: "less" }]
    : [{ text: say("ex.budget"), fils: b, op: "add" },
      { text: say("ex.actual"), fils: a, op: "less" }];
  const o = (title: string, result: string, parts: Part[], rule: string):
    Explanation => working({ id: `bud:act:${r.id}:${col}`, title,
    subject: r.name, summary: say("ex.actSummary"), result, parts, rule,
    scope: say("ex.scope"), from: say("ex.fromLedger") });
  switch (col) {
    case 1: return o(say("ex.budgetYtd"), say("ex.budgetYtd"),
      f.from === null ? months(bud, r.budget, month)
        : months(bud, f.budgetIn, month, from), say("ex.ruleFrom"));
    case 2: return o(say("ex.actualYtd"), say("ex.actualYtd"),
      months(bud, r.actual, month, from), say("ex.ruleActual"));
    case 3: return o(say("ex.varYtd"), say("ex.varYtd"),
      pair(f.budgetYtd, f.actualYtd), say("ex.ruleVar"));
    case 6: return o(say("ex.varMtd"), say("ex.varMtd"),
      pair(f.budgetMtd, f.actualMtd), say("ex.ruleVar"));
    default: return o(say("ex.forecast"), say("ex.forecast"), [
      { text: say("ex.budgetBefore"), fils: f.forecast - f.actualYtd -
        sumRow(r.budget, month + 1), op: "add" },
      { text: say("ex.actualYtd"), fils: f.actualYtd, op: "add" },
      { text: say("ex.budgetLeft"), fils: sumRow(r.budget, month + 1),
        op: "add" }], say("ex.ruleForecast"));
  }
}
