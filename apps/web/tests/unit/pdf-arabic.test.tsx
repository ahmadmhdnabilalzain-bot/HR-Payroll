import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { createT } from "../../src/i18n/t";
import { savePrefs } from "../../src/lib/prefs";
import { DownloadPdf, PrintPdf, type PdfDoc } from "../../src/pdf";
import { ArabicPdfError, hasArabic } from "../../src/pdf/arabic";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { latin1 } from "../helpers/pdf-text";

/**
 * The web PDF writer draws Latin text only (docs/arabic/pdf-plan.md).
 * Until the Arabic PDF stage is built, a document that holds Arabic is
 * refused, never written with "?", and the buttons say why (LEDGER
 * 24bs). The writer is the real one; only the browser download is
 * replaced.
 */
vi.mock("../../src/pdf/make", async () => {
  const { buildPdfBytes: build } = await import(
    "../../src/pdf/engine/layout");
  const made: PdfDoc[] = [];
  return {
    made,
    downloadPdf: async (doc: PdfDoc) => { build(doc); made.push(doc); },
    printPdf: async (doc: PdfDoc) => { build(doc); made.push(doc); },
  };
});
const made = (await import("../../src/pdf/make") as unknown as
  { made: PdfDoc[] }).made;

const english: PdfDoc = { kind: "report", title: "Payroll summary",
  sections: [{ paragraphs: ["Five people were paid."] }] };
const arabic: PdfDoc = { kind: "report", title: "ملخص الرواتب",
  sections: [{ paragraphs: ["تم دفع خمسة أشخاص."] }] };

beforeEach(() => {
  made.length = 0;
  try { localStorage.clear(); sessionStorage.clear(); } catch { /* none */ }
});
afterEach(cleanup);

const inLang = (lang: "en" | "ar", ui: React.ReactElement) => {
  savePrefs({ lang, theme: null });
  return render(<LocaleProvider>{ui}</LocaleProvider>);
};

describe("the PDF writer refuses Arabic", () => {
  it("finds Arabic letters anywhere in a document", () => {
    expect(hasArabic(english)).toBe(false);
    expect(hasArabic(arabic)).toBe(true);
    expect(hasArabic({ sections: [{ table: { columns: ["Name"],
      rows: [["Sara", { fils: 100 }, "سارة"]] } }] })).toBe(true);
    expect(hasArabic({ meta: [["Employee", 12], ["Note", "Latin only"]] }))
      .toBe(false);
    // Presentation forms (what a shaper writes) count too.
    expect(hasArabic("ﺍ")).toBe(true);
  });

  it("builds nothing for Arabic text: no file, never a '?'", () => {
    expect(() => buildPdfBytes(arabic)).toThrow(ArabicPdfError);
    expect(() => buildPdfBytes({ ...english, sections: [{ table: {
      columns: ["Name"], rows: [["سارة"]] } }] })).toThrow(ArabicPdfError);
    expect(() => buildPdfBytes({ ...english, subtitle: "عقد العمل" }))
      .toThrow(ArabicPdfError);
  });

  it("still builds an English document", () => {
    const bytes = buildPdfBytes(english);
    expect(latin1(bytes).startsWith("%PDF-1.4")).toBe(true);
  });
});

describe("the buttons in Arabic mode", () => {
  const t = createT("ar");
  it("an Arabic document is refused with the reason", async () => {
    inLang("ar", <DownloadPdf doc={arabic} menu={false} />);
    fireEvent.click(screen.getByRole("button"));
    expect((await screen.findByRole("status")).textContent)
      .toBe(t("tpl.pdfNoArabic"));
    expect(made).toEqual([]);
  });

  it("an English builder is used, and the page says so", async () => {
    inLang("ar", <DownloadPdf doc={arabic} english={() => english}
      menu={false} />);
    fireEvent.click(screen.getByRole("button"));
    expect((await screen.findByRole("status")).textContent)
      .toBe(t("tpl.pdfInEnglish"));
    expect(made).toEqual([expect.objectContaining({ title: english.title })]);
  });

  it("an English-only document downloads, with the note", async () => {
    inLang("ar", <DownloadPdf doc={() => english} menu={false} />);
    fireEvent.click(screen.getByRole("button"));
    expect((await screen.findByRole("status")).textContent)
      .toBe(t("tpl.pdfInEnglish"));
    expect(made.length).toBe(1);
  });

  it("Print follows the same rule", async () => {
    inLang("ar", <PrintPdf doc={arabic} />);
    fireEvent.click(screen.getByRole("button"));
    expect((await screen.findByRole("status")).textContent)
      .toBe(t("tpl.pdfNoArabic"));
    expect(made).toEqual([]);
  });
});

describe("the buttons in English mode", () => {
  it("download an English document with no note", async () => {
    inLang("en", <DownloadPdf doc={english} menu={false} />);
    fireEvent.click(screen.getByRole("button"));
    await vi.waitFor(() => expect(made.length).toBe(1));
    expect(screen.queryByRole("status")).toBeNull();
  });
});
