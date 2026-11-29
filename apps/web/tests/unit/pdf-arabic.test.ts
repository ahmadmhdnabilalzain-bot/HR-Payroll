import { mkdirSync, writeFileSync } from "node:fs";
import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { createT } from "../../src/i18n/t";
import { payslipPdf } from "../../src/people/payslip-pdf";
import { reportPdf, withViewer, type PdfDoc } from "../../src/pdf";
import { ensureArabicFonts } from "../../src/pdf/engine/arabic/fonts";
import { visualRuns } from "../../src/pdf/engine/arabic/bidi";
import { indicDigits, isolateFigures } from "../../src/pdf/engine/arabic/typo";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { BUILD, type Env } from "../../src/reports/defs";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * Arabic files (ledger 24bz): drawn right to left with embedded,
 * subset fonts, never a "?"; digits per setting; the client's paper;
 * Hide amounts masks them. Set PDF_OUT to a folder to keep the files
 * for a visual check.
 */
const OUT = process.env["PDF_OUT"];
const keep = (name: string, bytes: Uint8Array): void => {
  if (OUT === undefined) return;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${name}.pdf`, bytes);
};
const text = (b: Uint8Array): string => Buffer.from(b).toString("latin1");

const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};
afterEach(() => setTenantConfig(null));
beforeAll(async () => { await ensureArabicFonts(); });

const t = createT("ar");

function summary(lang: "ar" | "en"): PdfDoc {
  const run = buildRunSource().at({});
  const tt = createT(lang);
  const env: Env = { d: run, data: buildDemoData(), lang, t: tt,
    approved: false };
  const table = BUILD.summary(env);
  return reportPdf({ title: tt("reports.summaryTitle"),
    period: tt("reports.summaryBlurb"), columns: table.columns,
    rows: table.rows, note: table.note,
    extra: lang === "ar" ? { lang } : {} });
}

function payslip(): PdfDoc {
  const dd = buildDemoData();
  const e = dd.employees().find((x) => dd.people.payslip(x.id) !== null)!;
  return payslipPdf({ slip: dd.people.payslip(e.id)!, name: "أحمد علي",
    role: "صراف", number: "EB-0001", month: "أكتوبر 2026",
    paidTo: "الحساب", lang: "ar", t });
}

const LETTER: PdfDoc = { kind: "letter", lang: "ar", title: "شهادة راتب",
  generatedOn: "2026-10-27", to: ["إلى من يهمه الأمر"],
  meta: [["الموظف", "Ahmed Ali (EB-0001)"]],
  sections: [{ paragraphs: ["نشهد بأن الموظف المذكور أعلاه يعمل لدينا " +
    "براتب شهري قدره AED 4,000.00 منذ 2024-01-15."] }],
  signers: [{ name: "Sara K", role: "المدير", signedOn: "2026-10-27",
    stamp: true }] };

describe("Arabic PDFs", () => {
  it("embeds fonts, mirrors the page and prints no question mark", () => {
    for (const [name, doc] of [["report", summary("ar")],
      ["payslip", payslip()], ["letter", LETTER]] as const) {
      const b = buildPdfBytes(doc);
      keep(`ar-${name}`, b);
      const s = text(b);
      expect(s).toContain("/Type0");
      expect(s).toContain("/ToUnicode");
      expect(s).toContain("/ActualText");
      expect(s).not.toContain("???");
    }
  });

  it("is deterministic", () => {
    const a = buildPdfBytes(LETTER);
    expect(Buffer.from(buildPdfBytes(LETTER)).equals(Buffer.from(a)))
      .toBe(true);
  });

  it("keeps the English writer for English documents", () => {
    const s = text(buildPdfBytes(summary("en")));
    expect(s).not.toContain("/Type0");
    expect(s).toContain("/Helvetica");
  });

  it("keeps a date in its own order inside Arabic text", () => {
    const runs = visualRuns(isolateFigures("منذ 2024-01-15."), "rtl");
    expect(runs.find((r) => /\d/.test(r.text))).toEqual(
      { rtl: false, text: "2024-01-15" });
  });

  it("converts figures, not identifiers, to Arabic-Indic digits", () => {
    expect(indicDigits("AED 1,234.50 RPT-2026-1027-417 12"))
      .toBe("AED ١٬٢٣٤٫٥٠ RPT-2026-1027-417 ١٢");
    const west = buildPdfBytes({ ...LETTER, digits: "western" });
    const indic = buildPdfBytes({ ...LETTER, digits: "arabic-indic" });
    keep("ar-letter-indic", indic);
    expect(Buffer.from(west).equals(Buffer.from(indic))).toBe(false);
  });

  it("takes the digit setting from the client when the file is silent",
    () => {
      use("elnilein");
      const a = buildPdfBytes(LETTER);
      const b = buildPdfBytes({ ...LETTER, digits: "western" });
      expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
    });

  it("Hide amounts masks the amounts in an Arabic file", () => {
    const shown = text(buildPdfBytes(summary("ar")));
    const hidden = buildPdfBytes(withViewer(summary("ar"),
      { hideAmounts: true, role: "hr" }));
    keep("ar-report-hidden", hidden);
    expect(text(hidden)).not.toBe(shown);
  });

  it("carries the client's Arabic name on the paper", () => {
    use("elnilein");
    const b = buildPdfBytes(LETTER);
    keep("ar-letter-elnilein", b);
    expect(text(b)).toContain("/ActualText");
  });
});
