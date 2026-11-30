import { describe, expect, it } from "vitest";
import {
  autoMap, checkCell, checkRow, detectNumberContext, importRules,
  matchAllowed, missingRequired, normalizeHeader, parseBoolean, parseDate,
  parseNumber, pickCells, renderFinding, templateRows, type ColumnDef,
} from "../src/importer";

const rules = importRules("2026-11-30");
const date = (t: string, o?: "dmy" | "mdy") => parseDate(t, rules, o);
const say = (r: { problem: { code: string; params: Record<string, string> } }
  | { value: unknown }): string =>
  "problem" in r ? renderFinding("en", r.problem.code, r.problem.params)
    : "no problem";

const COLUMNS: ColumnDef[] = [
  { key: "code", label: "Customer code", type: "text", required: true,
    example: ["C1", "C2"], aliases: ["party code"] },
  { key: "name", label: "Customer name", type: "text", required: true,
    example: ["A", "B"] },
  { key: "creditLimit", label: "Credit limit AED", type: "number",
    example: ["1", "2"] },
  { key: "kind", label: "Customer type", type: "enum",
    allowed: ["CONTRACTOR", "GROUP_COMPANY"],
    example: ["Contractor", "Group company"] },
];
const col = (i: number): ColumnDef => COLUMNS[i] as ColumnDef;
const check = (i: number, raw: string,
  n?: ReturnType<typeof detectNumberContext>) =>
  checkCell(col(i), raw, rules, n);

describe("header matching", () => {
  it("normalises case, spaces and punctuation", () => {
    expect(normalizeHeader(" Customer_Code ")).toBe("customercode");
    expect(normalizeHeader("Credit limit (AED)")).toBe("creditlimitaed");
  });

  it("matches by label, key or alias and uses each header once", () => {
    const mapping = autoMap(COLUMNS,
      ["PARTY CODE", "customer name", "creditLimit", "Notes"]);
    expect(mapping).toEqual({ code: "PARTY CODE", name: "customer name",
      creditLimit: "creditLimit", kind: null });
  });

  it("prefers the remembered header when the file still has it", () => {
    const mapping = autoMap(COLUMNS, ["Cust", "Customer code", "Name"],
      { code: "Cust", name: "Name" });
    expect(mapping["code"]).toBe("Cust");
    expect(mapping["name"]).toBe("Name");
  });

  it("lists required columns left unmapped", () => {
    expect(missingRequired(COLUMNS, { code: "X", name: null }))
      .toEqual(["Customer name"]);
  });

  it("picks mapped cells by header and undoes the formula guard", () => {
    expect(pickCells(["A", "B"], ["'+971", " x "],
      { phone: "A", name: "B", other: null }))
      .toEqual({ phone: "+971", name: "x", other: "" });
  });
});

describe("parseDate", () => {
  it("reads ISO and day-first formats", () => {
    expect(date("2025-10-31")).toBe("2025-10-31");
    expect(date("31/10/2025")).toBe("2025-10-31");
    expect(date("1-11-2025")).toBe("2025-11-01");
    expect(date("31.10.25")).toBe("2025-10-31");
    expect(date("31-Oct-2025")).toBe("2025-10-31");
    expect(date("1 Sept 2025")).toBe("2025-09-01");
  });

  it("reads spreadsheet serial day numbers", () => {
    expect(date("45961")).toBe("2025-10-31");
  });

  it("rejects impossible dates and month-first dates past the 12th", () => {
    expect(date("31/02/2025")).toBeNull();
    expect(date("10/31/2025")).toBeNull();
    expect(date("yesterday")).toBeNull();
  });

  it("reads month first only when the file is declared that way", () => {
    expect(date("10/31/2025", "mdy")).toBe("2025-10-31");
  });
});

describe("parseNumber", () => {
  it("strips thousands separators and currency", () => {
    expect(parseNumber("1,250,000.50")).toBe("1250000.50");
    expect(parseNumber("AED 300")).toBe("300");
    expect(parseNumber(" 12 500 ")).toBe("12500");
  });

  it("reads negatives with a sign or accounting brackets", () => {
    expect(parseNumber("-45.5")).toBe("-45.5");
    expect(parseNumber("(1,000.00)")).toBe("-1000.00");
    expect(parseNumber("-0")).toBe("0");
  });

  it("rejects text", () => {
    expect(parseNumber("12a")).toBeNull();
    expect(parseNumber("1.2.3")).toBeNull();
  });
});

describe("parseBoolean and enums", () => {
  it("reads yes/no words in English and Arabic", () => {
    expect(parseBoolean("Yes")).toBe(true);
    expect(parseBoolean("n")).toBe(false);
    expect(parseBoolean("نعم")).toBe(true);
    expect(parseBoolean("maybe")).toBeNull();
  });

  it("matches enum values written as words", () => {
    const all = ["CONTRACTOR", "GROUP_COMPANY"];
    expect(matchAllowed("Group company", all)).toBe("GROUP_COMPANY");
    expect(matchAllowed("contractor", ["CONTRACTOR"])).toBe("CONTRACTOR");
    expect(matchAllowed("Builder", ["CONTRACTOR"])).toBeNull();
  });
});

describe("checkCell and checkRow", () => {
  it("explains each problem in plain words", () => {
    expect(say(check(0, ""))).toBe("Customer code is required.");
    expect(say(check(2, "abc"))).toBe('"abc" is not a number.');
    expect(say(check(2, "-5"))).toBe("Credit limit AED cannot be negative.");
    expect(say(check(3, "Builder"))).toBe('"Builder" is not a valid ' +
      "customer type. Use one of: Contractor, Group company.");
    const due: ColumnDef = { key: "d", label: "Due", type: "date",
      example: ["", ""] };
    expect(say(checkCell(due, "13/13/2025", rules))).toBe(
      '"13/13/2025" is not a date. Write it as 2025-10-31 or 31/10/2025.');
    const days: ColumnDef = { key: "n", label: "Days", type: "integer",
      example: ["", ""] };
    expect(say(checkCell(days, "1.5", rules)))
      .toBe('Days must be a whole number, not "1.5".');
  });

  it("returns typed values and every problem with its row number", () => {
    const result = checkRow(COLUMNS,
      { code: "C1", name: "", creditLimit: "1,000", kind: "x" }, 7, rules);
    expect(result.values).toEqual({ code: "C1", creditLimit: "1000" });
    expect(result.problems.map((p) => [p.row, p.column]))
      .toEqual([[7, "Customer name"], [7, "Customer type"]]);
  });

  it("treats a blank optional cell as empty", () => {
    expect(check(2, "  ")).toEqual({ value: null });
  });

  it("returns a date as ISO text", () => {
    const due: ColumnDef = { key: "d", label: "Due", type: "date",
      example: ["", ""] };
    expect(checkCell(due, "31/10/2025", rules)).toEqual(
      { value: "2025-10-31" });
  });
});

describe("templateRows", () => {
  it("writes labels then the two examples", () => {
    expect(templateRows(COLUMNS.slice(0, 2))).toEqual(
      [["Customer code", "Customer name"], ["C1", "A"], ["C2", "B"]]);
  });
});

describe("decimal comma and decimal point", () => {
  it("never reads a comma decimal as a thousands separator", () => {
    for (const v of ["1250,50", "1.250,50", "1 250,50", "0,5"]) {
      expect(parseNumber(v)).toBeNull();
    }
  });

  it("reads each value in the number format declared for the file", () => {
    expect(parseNumber("1250,50", "comma")).toBe("1250.50");
    expect(parseNumber("1.250,50", "comma")).toBe("1250.50");
    expect(parseNumber("1 250,50", "comma")).toBe("1250.50");
    expect(parseNumber("1.250.000", "comma")).toBe("1250000");
    expect(parseNumber("1,250.50", "comma")).toBeNull();
    expect(parseNumber("1,250,000.50")).toBe("1250000.50");
    expect(parseNumber("1,250,000")).toBe("1250000");
  });

  it("refuses a value that could be read either way when undeclared", () => {
    expect(parseNumber("1,250", "undeclared")).toBeNull();
    expect(parseNumber("1.250", "undeclared")).toBeNull();
    expect(parseNumber("1,250", "point")).toBe("1250");
    expect(parseNumber("1,250", "comma")).toBe("1.250");
    expect(parseNumber("1.250", "point")).toBe("1.250");
    expect(parseNumber("1.250", "comma")).toBe("1250");
    expect(parseNumber("0.250", "undeclared")).toBe("0.250");
    expect(parseNumber("1250", "undeclared")).toBe("1250");
    expect(parseNumber("1250.50", "undeclared")).toBe("1250.50");
  });

  it("works out the format from the values of the file", () => {
    const f = (c: string[]) => detectNumberContext(c).format;
    expect(f(["1250,50", "300", "1.250,00"])).toBe("comma");
    expect(f(["1,250.50", "300"])).toBe("point");
    expect(f(["1,250,000", "12"])).toBe("point");
    expect(f(["1.250.000", "12"])).toBe("comma");
    expect(f(["1,250", "1.250"])).toBe("undeclared");
    expect(f(["100", "200"])).toBe("undeclared");
    expect(f(["1250.50", "1250,50", "10.5"])).toBe("point");
  });

  it("explains a value that does not fit the file's format", () => {
    const ctx = detectNumberContext(["1250.50", "1250,50", "10.5"]);
    const mixed = say(check(2, "1250,50", ctx));
    expect(mixed).toContain('"1250,50"');
    expect(mixed).toMatch(/comma as the decimal/);
    const amb = say(check(2, "1,250", detectNumberContext(["1,250"])));
    expect(amb).toMatch(/"1,250".*(1250|1\.250)/);
  });

  it("refuses ambiguous values in a mixed file, and both on a tie", () => {
    const mixed = detectNumberContext(
      ["1250.50", "300.25", "1250,50", "1,250"]);
    expect(mixed).toMatchObject({ format: "point", mixed: true });
    expect(say(check(2, "1,250", mixed))).toContain("cannot be read");
    expect(say(check(2, "1250,50", mixed)))
      .toContain("comma as the decimal separator");
    expect(check(2, "300.25", mixed)).toEqual({ value: "300.25" });
    expect(check(2, "300", mixed)).toEqual({ value: "300" });
    const tie = detectNumberContext(["1250.50", "1250,50"]);
    expect(tie).toMatchObject({ format: "undeclared", mixed: true });
    expect(say(check(2, "1250.50", tie))).toContain("cannot be read");
    expect(say(check(2, "1250,50", tie))).toContain("cannot be read");
    expect(check(2, "1250", tie)).toEqual({ value: "1250" });
  });

  it("refuses a number written in E notation", () => {
    expect(say(check(2, "1.23457E+11"))).toMatch(/E notation/);
  });

  it("checkRow carries the row number of the rejected value", () => {
    const ctx = detectNumberContext(["1250.50", "1250,50"]);
    const result = checkRow(COLUMNS, { code: "C1", name: "A",
      creditLimit: "1250,50", kind: "Contractor" }, 9, rules, ctx);
    expect(result.problems.map((p) => [p.row, p.column]))
      .toEqual([[9, "Credit limit AED"]]);
  });
});
