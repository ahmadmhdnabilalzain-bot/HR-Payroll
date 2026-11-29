import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { createT } from "../../src/i18n/t";
import type { Cell } from "../../src/lib/csv";
import { BUILD, type Env } from "../../src/reports/defs";
import { findMoney } from "../../src/ui/moneyScan";

/**
 * Pay in a report is a typed cell (`{ fils }`), never a bare number or a
 * figure written into text: only a typed cell is masked by what it is.
 * The scan reads every table the report builders make, in the demo
 * data, and fails on a bare number of 100 or more (a pay figure
 * passed as a count) unless its column is a named count, and on text
 * that holds a figure.
 */
const COUNT_COLUMNS: ReadonlySet<string> = new Set(["Days left"]);

describe("report tables carry pay as typed cells", () => {
  const env: Env = { d: buildRunSource().at({}), data: buildDemoData(),
    lang: "en", t: createT("en"), approved: false };

  for (const [name, build] of Object.entries(BUILD)) {
    it(`${name}: no bare pay number and no figure in text`, () => {
      const table = (build as (e: Env) => { columns: { label: string }[];
        rows: Cell[][]; total?: Cell[] })(env);
      const rows = [...table.rows, ...(table.total === undefined ? []
        : [table.total])];
      const bad: string[] = [];
      for (const r of rows) {
        r.forEach((c, j) => {
          const col = table.columns[j]?.label ?? String(j);
          if (typeof c === "number" && c >= 100 && !COUNT_COLUMNS.has(col)) {
            bad.push(`${col}: bare number ${c}`);
          }
          if (typeof c === "string" && findMoney(c).length > 0) {
            bad.push(`${col}: text ${JSON.stringify(c)}`);
          }
        });
      }
      expect([...new Set(bad)]).toEqual([]);
    });
  }
});
