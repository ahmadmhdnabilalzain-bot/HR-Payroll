import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseCsv } from "../src/import/csv";
import { toGrid } from "../src/import/grid";
import { suggestMapping } from "../src/import/suggest";

function codeOf(fn: () => unknown): { code: string; detail: unknown } {
  try {
    fn();
  } catch (e) {
    const x = e as { code: string; detail: unknown };
    return { code: x.code, detail: x.detail };
  }
  throw new Error("did not throw");
}

const quoteAll = (rows: string[][]) => rows.map((r) => r.map((c) =>
  `"${c.replace(/"/g, "\"\"")}"`).join(",")).join("\r\n");

describe("parseCsv", () => {
  it("csv_quotes_and_crlf", () => {
    expect(parseCsv("a,b\r\n\"x, y\",\"z \"\"q\"\"\"\n"))
      .toEqual([["a", "b"], ["x, y", "z \"q\""]]);
  });
  it("csv_bom_and_semicolon", () => {
    expect(parseCsv("﻿a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("csv_unclosed_quote", () => {
    const r = codeOf(() => parseCsv("a\n\"b\nc"));
    expect(r.code).toBe("IMPORT_PARSE_FAILED");
    expect(r.detail).toEqual({ line: "2" });
  });
  it("csv_round_trip", () => {
    const grid = fc.array(fc.array(fc.string(), { minLength: 1,
      maxLength: 8 }), { minLength: 1, maxLength: 20 });
    fc.assert(fc.property(grid, (rows) => {
      expect(parseCsv(quoteAll(rows))).toEqual(rows);
    }), { numRuns: 200 });
  });
});

describe("toGrid", () => {
  const head = ["a", "b"];
  it("grid_limits", () => {
    const many = [head, ...Array.from({ length: 5001 }, () => ["1", "2"])];
    expect(codeOf(() => toGrid(many)).code).toBe("IMPORT_TOO_MANY_ROWS");
    const wide = [Array.from({ length: 101 }, (_, i) => `c${i}`), ["1"]];
    expect(codeOf(() => toGrid(wide)).code)
      .toBe("IMPORT_TOO_MANY_COLUMNS");
    const long = codeOf(() => toGrid([head, ["1", "x".repeat(1001)]]));
    expect(long).toEqual({ code: "IMPORT_CELL_TOO_LONG",
      detail: { row: "2", column: "2" } });
    expect(codeOf(() => toGrid([head])).code).toBe("IMPORT_EMPTY");
    const g = toGrid(parseCsv("a,b\n1,2\n\n3,4\n"));
    expect(g.rows.map((r) => r.rowNumber)).toEqual([2, 4]);
    expect(g.rows[1]!.cells).toEqual(["3", "4"]);
  });
});

describe("suggestMapping", () => {
  it("suggest_mapping", () => {
    const m = suggestMapping("employees",
      ["Emp No", "Full Name", "الاسم بالعربي", "Joining Date"]);
    expect(m.number).toBe(0);
    expect(m.fullName).toBe(1);
    expect(m.joiningDate).toBe(3);
    expect(new Set(Object.values(m)).size).toBe(Object.keys(m).length);
  });
});
