import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { createT } from "../../src/i18n/t";
import {
  csvOfSheets, parseCsv, reportSheet, sheetOfCsv, sheetsFor, sheetsOfPdf,
} from "../../src/lib/exportData";
import { toCsv } from "../../src/lib/csv";
import { toXlsx } from "../../src/lib/xlsx";
import { reportPdf, type PdfDoc } from "../../src/pdf";
import { BUILD, type Env } from "../../src/reports/defs";
import { MONEY_MASK } from "../../src/ui/mask";
import { unzip } from "../helpers/unzip";

const d = buildRunSource().at({});
const t = createT("en");
const env: Env = { d, data: buildDemoData(), lang: "en", t,
  approved: false };

/** The payroll summary, the screen's own rows (pay figures in text). */
function summary(): PdfDoc {
  const table = BUILD.summary(env);
  return reportPdf({ title: t("reports.summaryTitle"),
    period: t("reports.summaryBlurb"), columns: table.columns,
    rows: table.rows, note: table.note });
}

const everything = (sheets: ReturnType<typeof sheetsFor>): string =>
  csvOfSheets(sheets) + Object.values(unzip(toXlsx(sheets))).join("\n");

const PAY = /\d{1,3}(?:,\d{3})+\.\d{2}|\d{4,}\.\d{2}/;
const staff = { hideAmounts: false, role: "hr" };

describe("exported data", () => {
  it("a report's csv is the same bytes as before", () => {
    const rows = [["Ada", { fils: fils(123456n) }, 3]] as const;
    const sheet = reportSheet({ title: "T", period: "P",
      columns: ["Person", "Gross", "Days"], rows,
      total: ["Total", { fils: fils(123456n) }, 3] });
    expect(csvOfSheets([sheet])).toBe(toCsv([["Person", "Gross", "Days"],
      ...rows, ["Total", { fils: fils(123456n) }, 3]]));
  });

  it("the IT export of real pay figures holds none of them", () => {
    const doc = summary();
    const open = everything(sheetsFor(doc, staff));
    expect(open).toMatch(PAY);
    expect(open).toContain("933730.94");
    const it = everything(sheetsFor(doc, { hideAmounts: false, role: "it" }));
    expect(it).not.toMatch(PAY);
    expect(it).not.toContain("933730.94");
    expect(it).toContain(MONEY_MASK);
  });

  it("hidden amounts mask the same, in every position", () => {
    const sheets = [reportSheet({ title: "Pay AED 1,234.56",
      period: "Net 1,234.56", columns: ["AED 9,999.99"],
      rows: [[{ fils: fils(123456n) }, "AED 1,234.56 net", 7]],
      total: [{ fils: fils(123456n) }] })];
    const out = everything(sheetsFor(sheets,
      { hideAmounts: true, role: "hr" }));
    expect(out).not.toMatch(PAY);
    expect(out).not.toContain("1234.56");
    expect(out).toContain(",7");
  });

  it("a document that says hide-amounts is masked for everyone", () => {
    const doc: PdfDoc = { ...summary(), hideAmounts: true };
    expect(everything(sheetsFor(doc, staff))).not.toMatch(PAY);
  });

  it("a letter exports its fields, not its body", () => {
    const doc: PdfDoc = { kind: "letter", title: "Salary certificate",
      reference: "LTR-1", to: ["The Manager", "Some Bank"],
      meta: [["Purpose", "Visa"], ["Issued", "2026-10-27"]],
      sections: [{ paragraphs: ["This is to certify that Ada earns"] }],
      signers: [{ name: "Omar", role: "General manager",
        signedOn: "2026-10-27" }] };
    const [sheet] = sheetsOfPdf(doc);
    expect(sheet!.rows).toEqual([["Reference", "LTR-1"],
      ["Purpose", "Visa"], ["Issued", "2026-10-27"],
      ["To", "The Manager, Some Bank"],
      ["Signer: General manager", "Omar, 2026-10-27"]]);
    expect(everything(sheetsFor(doc, staff))).not.toContain("certify");
  });

  it("several tables become several sheets, one csv stacks them", () => {
    const doc: PdfDoc = { kind: "report", title: "Run", sections: [
      { heading: "People", table: { columns: ["A"], rows: [["x"]] } },
      { heading: "Files", table: { columns: ["B"], rows: [["y"]],
        total: ["z"] } },
      { kvs: [["Count", 2]] }] };
    const sheets = sheetsOfPdf(doc);
    expect(sheets.map((s) => s.name)).toEqual(["People", "Files",
      "Details"]);
    const csv = csvOfSheets(sheets).replace(/^﻿/, "");
    expect(csv.split("\r\n")).toEqual(["Run: People", "A", "x", "",
      "Run: Files", "B", "y", "z", "", "Run", "Field,Value", "Count,2", ""]);
    expect(Object.keys(unzip(toXlsx(sheets)))).toContain(
      "xl/worksheets/sheet3.xml");
  });

  it("csv text reads back to the same rows", () => {
    const text = toCsv([["a", "b,c", 'say "hi"'], ["1", "two\nlines", "="]]);
    expect(parseCsv(text)).toEqual([["a", "b,c", 'say "hi"'],
      ["1", "two\nlines", "'="]]);
    expect(sheetOfCsv("S", text).header).toEqual(["a", "b,c", 'say "hi"']);
  });
});
