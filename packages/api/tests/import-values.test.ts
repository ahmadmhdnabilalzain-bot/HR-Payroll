import { describe, expect, it } from "vitest";
import {
  echoValue,
  readDate,
  readEmiratesId,
  readIban,
  readMoney,
  readPersonId,
  readTime,
} from "../src/import/values";
import { csvField, findingsCsv, guardCell } from
  "../src/import/findings-csv";

describe("import values", () => {
  it("reads dates day first and flags ambiguous ones", () => {
    expect(readDate("31/02/2026")).toEqual({ ok: false,
      code: "INVALID_DATE" });
    const amb = readDate("05/03/2026");
    expect(amb).toMatchObject({ ok: true, value: "2026-03-05",
      warning: "DAY_FIRST_ASSUMED" });
    expect((amb as { note: string }).note).toBe("read as 5 March 2026");
    expect(readDate("25/03/2026")).toEqual({ ok: true,
      value: "2026-03-25" });
    expect(readDate("2026-02-29").ok).toBe(false);
    expect(readDate("03-25-2026").ok).toBe(false);
  });
  it("reads money in fils", () => {
    expect(readMoney("1,234.50")).toEqual({ ok: true, value: 123450n });
    expect(readMoney("AED 4000")).toEqual({ ok: true, value: 400000n });
    expect(readMoney("د.إ 12.5")).toEqual({ ok: true, value: 1250n });
    expect(readMoney("4000.505")).toEqual({ ok: false,
      code: "INVALID_MONEY" });
    expect(readMoney("-5.00")).toEqual({ ok: false,
      code: "NEGATIVE_AMOUNT" });
    expect(readMoney("1,23.00").ok).toBe(false);
  });
  it("reads ids and IBANs", () => {
    expect(readPersonId("123")).toEqual({ ok: true,
      value: "00000000000123" });
    expect(readEmiratesId("784-1990-1234567-1")).toEqual({ ok: true,
      value: "784199012345671" });
    expect(readIban("AE07 0331 2345 6789 0123 456").ok).toBe(true);
    expect(readIban("AE0703312345678901234X")).toEqual({ ok: false,
      code: "INVALID_IBAN" });
    expect(readTime("9:05")).toEqual({ ok: true, value: "09:05" });
    expect(readTime("24:00").ok).toBe(false);
  });
  it("echoes values quoted, safe and short", () => {
    expect(echoValue("=cmd|x")).toBe("\"=cmd|x\"");
    expect(echoValue("x".repeat(60))).toBe(`"${"x".repeat(40)}"`);
    expect(echoValue("a\u0007bé")).toBe("\"a?b?\"");
  });
  it("guards CSV cells that a spreadsheet would run", () => {
    for (const v of ["=1+1", "+1", "-1", "@SUM(A1)", "\tx", "\rx"]) {
      expect(guardCell(v).startsWith("'"), v).toBe(true);
    }
    expect(csvField("a,b")).toBe("\"a,b\"");
    const csv = findingsCsv([{ row: 2, column: 1, field: null,
      code: "NO_CHANGE", severity: "warning", message: "=HYPERLINK(1)" }]);
    expect(csv.split("\r\n")[1]).toContain(",'=HYPERLINK(1)");
  });
});
