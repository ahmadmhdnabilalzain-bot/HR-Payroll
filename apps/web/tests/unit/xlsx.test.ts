import { fils } from "@payroll/engine";
import { crc32 as nodeCrc } from "node:zlib";
import { describe, expect, it } from "vitest";
import { crc32, safeSheetName, toXlsx, columnName, type Sheet }
  from "../../src/lib/xlsx";
import { unzip } from "../helpers/unzip";

const sheet: Sheet = { name: "Payroll / October", title: "Payroll summary",
  subtitle: "October 2026",
  header: ["Person", "Gross", "Days"],
  rows: [["A & B <ops>", { fils: fils(93373094n) }, 31],
    ["=1+1", { fils: fils(-118064n) }, 0],
    ["−AED 5.00", { fils: fils(5n) }, 12]],
  total: ["Total", { fils: fils(93260035n) }, 43] };

describe("xlsx writer", () => {
  const files = unzip(toXlsx([sheet]));

  it("has-the-parts-a-workbook-needs", () => {
    expect(Object.keys(files).sort()).toEqual([
      "[Content_Types].xml", "_rels/.rels", "xl/_rels/workbook.xml.rels",
      "xl/styles.xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml"]);
    expect(files["xl/_rels/workbook.xml.rels"]).toContain("styles.xml");
    expect(files["[Content_Types].xml"]).toContain("/xl/styles.xml");
  });

  it("crc-matches-node", () => {
    const d = new TextEncoder().encode("The quick brown fox");
    expect(crc32(d)).toBe(nodeCrc(d));
  });

  it("sheet-name-is-safe-and-from-the-document", () => {
    expect(files["xl/workbook.xml"]).toContain('name="Payroll October"');
    expect(safeSheetName("a:b*c?d/e\\f[g]")).toBe("a b c d e f g");
    expect(safeSheetName("x".repeat(40))).toHaveLength(31);
    expect(safeSheetName("Same", ["same"])).toBe("Same 2");
    expect(safeSheetName("")).toBe("Sheet");
  });

  it("numbers-are-numbers-amounts-have-two-decimals-and-aed", () => {
    const x = files["xl/worksheets/sheet1.xml"]!;
    expect(x).toContain("<v>933730.94</v>");
    expect(x).toContain("<v>-1180.64</v>");
    expect(x).toContain("<v>0.05</v>");
    expect(x).toMatch(/<c r="C5"><v>31<\/v><\/c>/);
    expect(files["xl/styles.xml"]).toContain(
      'formatCode="&quot;AED&quot; #,##0.00"');
  });

  it("text-is-escaped-and-formulas-are-defused", () => {
    const x = files["xl/worksheets/sheet1.xml"]!;
    expect(x).toContain("A &amp; B &lt;ops&gt;");
    expect(x).toContain("'=1+1");
    expect(x).toContain("'-AED 5.00");
    expect(x).not.toMatch(/<f>/);
  });

  it("header-is-bold-and-frozen-and-title-comes-first", () => {
    const x = files["xl/worksheets/sheet1.xml"]!;
    expect(x).toContain('<c r="A1" s="3" t="inlineStr">');
    expect(x).toContain('<c r="A4" s="1" t="inlineStr">');
    expect(x).toContain('<pane ySplit="4" topLeftCell="A5" ' +
      'activePane="bottomLeft" state="frozen"/>');
    expect(x.indexOf("<sheetViews>")).toBeLessThan(x.indexOf("<cols>"));
    expect(x.indexOf("<cols>")).toBeLessThan(x.indexOf("<sheetData>"));
    expect(x).toContain('<c r="B8" s="5">');
  });

  it("column-widths-follow-the-content", () => {
    const x = files["xl/worksheets/sheet1.xml"]!;
    const w = [...x.matchAll(/<col [^>]*width="([\d.]+)"/g)]
      .map((m) => Number(m[1]));
    expect(w).toHaveLength(3);
    expect(w[0]!).toBeGreaterThan(w[2]!);
    expect(w.every((n) => n >= 8 && n <= 60)).toBe(true);
  });

  it("strips-characters-xml-cannot-carry", () => {
    const f = unzip(toXlsx([{ name: "x", header: ["a\u0001b\ud800"],
      rows: [] }]));
    expect(f["xl/worksheets/sheet1.xml"]).toContain(">ab<");
  });

  it("several-sheets-get-unique-names", () => {
    const f = unzip(toXlsx([{ name: "Same", header: ["a"], rows: [] },
      { name: "same", header: ["b"], rows: [] }]));
    expect(f["xl/workbook.xml"]).toContain('name="Same"');
    expect(f["xl/workbook.xml"]).toContain('name="same 2"');
    expect(Object.keys(f)).toContain("xl/worksheets/sheet2.xml");
  });

  it("is-the-same-bytes-every-time", () => {
    expect(toXlsx([sheet])).toEqual(toXlsx([sheet]));
  });

  it("names-columns", () => {
    expect([0, 25, 26, 701, 702].map(columnName))
      .toEqual(["A", "Z", "AA", "ZZ", "AAA"]);
  });
});
