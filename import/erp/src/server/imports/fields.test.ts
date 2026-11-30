import { describe, expect, it } from "vitest";
import { autoMap, checkCell, checkRow, detectNumberContext, matchAllowed, missingRequired, normalizeHeader, parseBoolean, parseDate, parseNumber, pickCells, templateRows, type ColumnDef } from "./fields";

const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

const COLUMNS: ColumnDef[] = [
  { key: "code", label: "Customer code", type: "text", required: true, example: ["C1", "C2"], aliases: ["party code"] },
  { key: "name", label: "Customer name", type: "text", required: true, example: ["A", "B"] },
  { key: "creditLimit", label: "Credit limit AED", type: "number", example: ["1", "2"] },
  { key: "kind", label: "Customer type", type: "enum", allowed: ["CONTRACTOR", "GROUP_COMPANY"], example: ["Contractor", "Group company"] },
];

describe("header matching", () => {
  it("normalises case, spaces and punctuation", () => {
    expect(normalizeHeader(" Customer_Code ")).toBe("customercode");
    expect(normalizeHeader("Credit limit (AED)")).toBe("creditlimitaed");
  });

  it("matches by label, key or alias and uses each header once", () => {
    const mapping = autoMap(COLUMNS, ["PARTY CODE", "customer name", "creditLimit", "Notes"]);
    expect(mapping).toEqual({ code: "PARTY CODE", name: "customer name", creditLimit: "creditLimit", kind: null });
  });

  it("prefers the remembered header when the file still has it", () => {
    const mapping = autoMap(COLUMNS, ["Cust", "Customer code", "Name"], { code: "Cust", name: "Name" });
    expect(mapping.code).toBe("Cust");
    expect(mapping.name).toBe("Name");
  });

  it("lists required columns left unmapped", () => {
    expect(missingRequired(COLUMNS, { code: "X", name: null })).toEqual(["Customer name"]);
  });

  it("picks mapped cells by header and undoes the formula guard", () => {
    expect(pickCells(["A", "B"], ["'+971", " x "], { phone: "A", name: "B", other: null })).toEqual({ phone: "+971", name: "x", other: "" });
  });
});

describe("parseDate", () => {
  it("reads ISO and day-first formats", () => {
    expect(parseDate("2025-10-31")).toEqual(day(2025, 10, 31));
    expect(parseDate("31/10/2025")).toEqual(day(2025, 10, 31));
    expect(parseDate("1-11-2025")).toEqual(day(2025, 11, 1));
    expect(parseDate("31.10.25")).toEqual(day(2025, 10, 31));
    expect(parseDate("31-Oct-2025")).toEqual(day(2025, 10, 31));
    expect(parseDate("1 Sept 2025")).toEqual(day(2025, 9, 1));
  });

  it("reads Excel serial day numbers", () => {
    expect(parseDate("45961")).toEqual(day(2025, 10, 31));
  });

  it("rejects impossible dates and US month-first dates past the 12th", () => {
    expect(parseDate("31/02/2025")).toBeNull();
    expect(parseDate("10/31/2025")).toBeNull();
    expect(parseDate("yesterday")).toBeNull();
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
    expect(matchAllowed("Group company", ["CONTRACTOR", "GROUP_COMPANY"])).toBe("GROUP_COMPANY");
    expect(matchAllowed("contractor", ["CONTRACTOR"])).toBe("CONTRACTOR");
    expect(matchAllowed("Builder", ["CONTRACTOR"])).toBeNull();
  });
});

describe("checkCell and checkRow", () => {
  it("explains each problem in plain words", () => {
    expect(checkCell(COLUMNS[0], "")).toEqual({ problem: "Customer code is required." });
    expect(checkCell(COLUMNS[2], "abc")).toEqual({ problem: '"abc" is not a number.' });
    expect(checkCell(COLUMNS[2], "-5")).toEqual({ problem: "Credit limit AED cannot be negative." });
    expect(checkCell(COLUMNS[3], "Builder")).toEqual({ problem: '"Builder" is not a valid customer type. Use one of: Contractor, Group company.' });
    expect(checkCell({ key: "d", label: "Due", type: "date", example: ["", ""] }, "13/13/2025")).toEqual({ problem: '"13/13/2025" is not a date. Write it as 2025-10-31 or 31/10/2025.' });
    expect(checkCell({ key: "n", label: "Days", type: "integer", example: ["", ""] }, "1.5")).toEqual({ problem: 'Days must be a whole number, not "1.5".' });
  });

  it("returns typed values and every problem of the row with its row number", () => {
    const result = checkRow(COLUMNS, { code: "C1", name: "", creditLimit: "1,000", kind: "x" }, 7);
    expect(result.values).toEqual({ code: "C1", creditLimit: "1000" });
    expect(result.problems.map((p) => [p.row, p.column])).toEqual([[7, "Customer name"], [7, "Customer type"]]);
  });

  it("treats a blank optional cell as empty", () => {
    expect(checkCell(COLUMNS[2], "  ")).toEqual({ value: null });
  });
});

describe("templateRows", () => {
  it("writes labels then the two examples", () => {
    expect(templateRows(COLUMNS.slice(0, 2))).toEqual([["Customer code", "Customer name"], ["C1", "A"], ["C2", "B"]]);
  });
});

describe("decimal comma and decimal point (MIG-006)", () => {
  it("never reads a comma decimal as a thousands separator", () => {
    expect(parseNumber("1250,50")).toBeNull();
    expect(parseNumber("1.250,50")).toBeNull();
    expect(parseNumber("1 250,50")).toBeNull();
    expect(parseNumber("0,5")).toBeNull();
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

  it("a single separator followed by three digits could be either, so an undeclared format refuses it", () => {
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
    expect(detectNumberContext(["1250,50", "300", "1.250,00"]).format).toBe("comma");
    expect(detectNumberContext(["1,250.50", "300"]).format).toBe("point");
    expect(detectNumberContext(["1,250,000", "12"]).format).toBe("point");
    expect(detectNumberContext(["1.250.000", "12"]).format).toBe("comma");
    expect(detectNumberContext(["1,250", "1.250"]).format).toBe("undeclared");
    expect(detectNumberContext(["100", "200"]).format).toBe("undeclared");
    expect(detectNumberContext(["1250.50", "1250,50", "10.5"]).format).toBe("point");
  });

  it("explains a value that does not fit the file's format, with the value in the message", () => {
    const context = detectNumberContext(["1250.50", "1250,50", "10.5"]);
    const column = COLUMNS[2];
    const mixed = checkCell(column, "1250,50", context);
    expect(mixed).toEqual({ problem: expect.stringContaining('"1250,50"') });
    expect((mixed as { problem: string }).problem).toMatch(/comma as the decimal/);
    const ambiguous = checkCell(column, "1,250", detectNumberContext(["1,250"]));
    expect((ambiguous as { problem: string }).problem).toMatch(/"1,250".*(1250|1\.25)/);
  });

  it("a file that shows both styles refuses every ambiguous value too, and on a tie refuses both styles", () => {
    const mixed = detectNumberContext(["1250.50", "300.25", "1250,50", "1,250"]);
    expect(mixed).toMatchObject({ format: "point", mixed: true });
    expect(checkCell(COLUMNS[2], "1,250", mixed)).toEqual({ problem: expect.stringContaining("cannot be read") });
    expect(checkCell(COLUMNS[2], "1250,50", mixed)).toEqual({ problem: expect.stringContaining("comma as the decimal separator") });
    expect(checkCell(COLUMNS[2], "300.25", mixed)).toEqual({ value: "300.25" });
    expect(checkCell(COLUMNS[2], "300", mixed)).toEqual({ value: "300" });
    const tie = detectNumberContext(["1250.50", "1250,50"]);
    expect(tie).toMatchObject({ format: "undeclared", mixed: true });
    expect(checkCell(COLUMNS[2], "1250.50", tie)).toEqual({ problem: expect.stringContaining("cannot be read") });
    expect(checkCell(COLUMNS[2], "1250,50", tie)).toEqual({ problem: expect.stringContaining("cannot be read") });
    expect(checkCell(COLUMNS[2], "1250", tie)).toEqual({ value: "1250" });
  });

  it("checkRow carries the row number of the rejected value", () => {
    const context = detectNumberContext(["1250.50", "1250,50"]);
    const result = checkRow(COLUMNS, { code: "C1", name: "A", creditLimit: "1250,50", kind: "Contractor" }, 9, context);
    expect(result.problems.map((p) => [p.row, p.column])).toEqual([[9, "Credit limit AED"]]);
  });
});
