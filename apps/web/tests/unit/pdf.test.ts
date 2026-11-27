import { fils } from "@payroll/engine";
import { letterCodeOf } from "@payroll/demo-data";
import { describe, expect, it } from "vitest";
import { INITIAL, reduce } from "../../src/demo/state";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { formatMoney } from "../../src/i18n/format";
import { createT } from "../../src/i18n/t";
import { buildPdf, reportPdf, withViewer, type PdfDoc }
  from "../../src/pdf";
import { buildPdfBytes, referenceOf } from "../../src/pdf/engine/layout";
import { BUILD, type Env } from "../../src/reports/defs";
import { MONEY_MASK } from "../../src/ui/mask";
import { latin1, pdfPages, pdfText } from "../helpers/pdf-text";

const d = buildRunSource().at({});
const t = createT("en");
const env: Env = { d, data: buildDemoData(), lang: "en", t,
  approved: false };

/** The payroll summary as the report page builds it. */
function summaryDoc(): PdfDoc {
  const table = BUILD.summary(env);
  return reportPdf({ title: t("reports.summaryTitle"),
    period: t("reports.summaryBlurb"), columns: table.columns,
    rows: table.rows, note: table.note });
}

const text = (doc: PdfDoc): string => pdfText(buildPdfBytes(doc))
  .join("\n");

describe("PDF generator", () => {
  it("writes a real PDF: header, trailer, offsets that point at objects",
    async () => {
      const blob = await buildPdf(summaryDoc());
      expect(blob.type).toBe("application/pdf");
      const bytes = buildPdfBytes(summaryDoc());
      const s = latin1(bytes);
      expect(s.startsWith("%PDF-1.4")).toBe(true);
      expect(s.trimEnd().endsWith("%%EOF")).toBe(true);
      const at = Number(/startxref\n(\d+)/.exec(s)?.[1]);
      expect(s.slice(at, at + 4)).toBe("xref");
      const offsets = [...s.slice(at).matchAll(/(\d{10}) 00000 n/g)]
        .map((m) => Number(m[1]));
      offsets.forEach((o, i) => expect(s.slice(o).startsWith(
        `${i + 1} 0 obj`)).toBe(true));
      expect(blob.size).toBe(bytes.length);
    });

  it("carries the letterhead, title, reference, date, page and footer",
    () => {
      const doc = summaryDoc();
      const out = text(doc);
      const ref = referenceOf("report", doc.title, "2026-10-27");
      expect(ref).toMatch(/^RPT-2026-1027-\d{3}$/);
      for (const want of ["Zarqan Demo Bank", doc.title, ref,
        "27 October 2026", "Page 1 of 1", "Fictional demo data",
        letterCodeOf(ref, "report")]) {
        expect(out).toContain(want);
      }
    });

  it("prints the payroll summary's figures from the screen's rows", () => {
    const out = text(summaryDoc());
    expect(out).toContain(formatMoney(d.totals.net, "en")
      .replace(/[⁦-⁩]/g, ""));
    expect(out).toContain("AED 933,730.94");
    expect(out).toContain("AED 938,680.94");
    expect(out).toContain(formatMoney(d.totals.gross, "en")
      .replace(/[⁦-⁩]/g, ""));
    expect(out).toContain(formatMoney(d.file.total, "en")
      .replace(/[⁦-⁩]/g, ""));
  });

  it("writes a fall with the true minus (U+2212)", () => {
    const out = text({ kind: "statement", title: "Change", sections: [{
      kvs: [["Fall", { fils: fils(-495000n), signed: true }]] }] });
    expect(out).toContain("−AED 4,950.00");
  });

  it("masks every amount inside the file when amounts are hidden", () => {
    const out = text({ ...summaryDoc(), hideAmounts: true,
      subtitle: "Net AED 933,730.94 this month" });
    expect(out).toContain(MONEY_MASK);
    expect(out).not.toContain("933,730.94");
    expect(out).not.toContain("938,680.94");
    expect(out).not.toMatch(/AED \d/);
  });

  it("masks the file for the IT manager, even with amounts shown", () => {
    const asIt = reduce(INITIAL, { type: "role", role: "it" });
    expect(asIt.hideAmounts).toBe(false);
    const doc = withViewer(summaryDoc(), asIt);
    expect(doc.hideAmounts).toBe(true);
    const out = text(doc);
    expect(out).not.toContain("933,730.94");
    expect(out).toContain(MONEY_MASK);
    // Hide amounts, switched on by the viewer, reaches the file too.
    const hr = reduce(INITIAL, { type: "toggle-amounts" });
    expect(text(withViewer(summaryDoc(), hr))).not.toContain("933,730.94");
    // A doc that asks to hide cannot be turned back on by the viewer.
    expect(withViewer({ ...summaryDoc(), hideAmounts: true },
      { hideAmounts: false, role: "hr" }).hideAmounts).toBe(true);
  });

  it("runs a long table over pages, the header row on each", () => {
    const rows = Array.from({ length: 140 }, (_, i) =>
      [`Person ${i + 1}`, { fils: fils(BigInt(100000 + i)) }]);
    const bytes = buildPdfBytes({ kind: "list", title: "Long list",
      sections: [{ table: { columns: ["Name", "Net pay"], rows } }] });
    const n = pdfPages(bytes);
    expect(n).toBeGreaterThan(2);
    const pages = pdfText(bytes);
    pages.forEach((p, i) => {
      expect(p).toContain("Net pay");
      expect(p).toContain(`Page ${i + 1} of ${n}`);
    });
    expect(pages.join("\n")).toContain("Person 140");
  });

  it("draws a letter's signer block and stamp, and its own code", () => {
    const code = letterCodeOf("ltr-1", "emp-005");
    const out = text({ kind: "letter", title: "Salary certificate",
      to: ["To whom it may concern"], verification: code,
      sections: [{ paragraphs: ["This letter confirms employment."] }],
      signers: [{ name: "Mariam Al Hashimi", role: "Head of HR",
        signedOn: "2026-10-27", stamp: true }] });
    for (const want of [code, "Mariam Al Hashimi", "Head of HR",
      "Signed 27 October 2026", "ZARQAN", "DEMO BANK"]) {
      expect(out).toContain(want);
    }
  });

  it("gives the same bytes for the same input", () => {
    const a = buildPdfBytes(summaryDoc());
    const b = buildPdfBytes(summaryDoc());
    expect(latin1(a)).toBe(latin1(b));
  });

  it("turns a wide table to landscape", () => {
    const s = latin1(buildPdfBytes({ kind: "report", title: "Wide",
      landscape: true, sections: [] }));
    expect(s).toContain("/MediaBox [0 0 841.89 595.28]");
  });
});
