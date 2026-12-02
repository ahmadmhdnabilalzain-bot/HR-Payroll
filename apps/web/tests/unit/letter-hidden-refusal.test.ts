import { fils } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { INITIAL } from "../../src/demo/state";
import { carriesAmount } from "../../src/pdf/amounts";
import { withViewer, refusedWhileHidden } from "../../src/pdf/DownloadPdf";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { ensureArabicFonts } from "../../src/pdf/engine/arabic/fonts";
import type { PdfDoc } from "../../src/pdf/types";
import { letterPdf } from "../../src/people/papers/letter-pdf";
import { letterRows } from "../../src/people/papers/model";
import { pdfText } from "../helpers/pdf-text";

/**
 * A letter that states an amount (a salary certificate) is refused on
 * download and print while amounts are hidden: the tap makes no file, so
 * no masked certificate goes out. The on-screen letter stays masked, and
 * a document that is not a letter keeps its masked file (the rule is
 * refusedWhileHidden in pdf/DownloadPdf.tsx). An amount is read from its
 * currency, a fils cell or a pay column, never from a bare identifier.
 */

const HIDDEN = { hideAmounts: true, role: "hr" };
const SHOWN = { hideAmounts: false, role: "hr" };

const d = buildDemoSource().at({});
let cert: PdfDoc;
let noc: PdfDoc;

beforeAll(async () => {
  await loadTimeSource();
  await ensureArabicFonts();
  const rows = letterRows(d, INITIAL);
  const c = rows.find((r) => r.kind === "salary-certificate" &&
    r.monthlySalary !== null)!;
  const n = rows.find((r) => r.kind === "noc")!;
  cert = letterPdf({ data: d }, c);
  noc = letterPdf({ data: d }, n);
});

describe("a letter that states an amount, while amounts are hidden", () => {
  it("the salary certificate states an amount and is refused hidden", () => {
    expect(carriesAmount(cert)).toBe(true);
    expect(refusedWhileHidden(withViewer(cert, HIDDEN))).toBe(true);
  });

  it("the same certificate is made when amounts are shown", () => {
    expect(refusedWhileHidden(withViewer(cert, SHOWN))).toBe(false);
  });

  it("a letter with no amount is never refused, even when hidden", () => {
    expect(carriesAmount(noc)).toBe(false);
    expect(refusedWhileHidden(withViewer(noc, HIDDEN))).toBe(false);
  });

  it("the IT seat, who sees no pay, is refused the same way", () => {
    expect(refusedWhileHidden(withViewer(cert, { hideAmounts: false,
      role: "it" }))).toBe(true);
  });

  it("the writer masks the figure in the file, so no amount is printed",
    () => {
      const text = pdfText(buildPdfBytes(withViewer(cert, HIDDEN))).join("\n");
      expect(text).toContain("AED ••••••");
      expect(text).not.toMatch(/\d{1,3},\d{3}\.\d{2}/);
    });
});

describe("a document that is not a letter keeps its masked file", () => {
  const statement: PdfDoc = { kind: "statement", title: "Statement",
    sections: [{ paragraphs: ["Net pay AED 43,600.00 this month."] }] };

  it("states an amount but is made masked, not refused", () => {
    expect(carriesAmount(statement)).toBe(true);
    expect(refusedWhileHidden(withViewer(statement, HIDDEN))).toBe(false);
  });
});

describe("what counts as an amount", () => {
  it("an amount in fils is an amount", () => {
    const doc: PdfDoc = { kind: "letter", title: "Letter", sections: [{
      kvs: [["Due", { fils: fils(100n) }]] }] };
    expect(carriesAmount(doc)).toBe(true);
  });

  it("a figure in a pay column is an amount", () => {
    const doc: PdfDoc = { kind: "letter", title: "Letter", sections: [{
      table: { columns: ["Name", "Pay"], rows: [["A", "1,000"]],
        money: [1] } }] };
    expect(carriesAmount(doc)).toBe(true);
  });

  it("an employee number or a count is not an amount", () => {
    const doc: PdfDoc = { kind: "letter", title: "Letter", meta: [
      ["Employee", "Fatima (EMP-0012)"]], sections: [{
      paragraphs: ["Three requests, 2026."] }] };
    expect(carriesAmount(doc)).toBe(false);
  });
});
