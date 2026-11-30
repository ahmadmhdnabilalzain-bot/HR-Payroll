import type { PdfDoc } from "./types";
import { pdfName } from "./report";
import { KEEP_URL_MS, savePdf, touchWebKit } from "./ios";

/** The file as a Blob (application/pdf). */
export async function buildPdf(doc: PdfDoc): Promise<Blob> {
  const { buildPdfBytes } = await import("./engine/layout");
  const { pdfMode } = await import("./engine/mode");
  // An Arabic file needs its fonts first (their own lazy chunk, with
  // the font parser; an English file never loads either).
  if (pdfMode(doc) !== "en") {
    const { ensureArabicFonts } = await import("./engine/arabic/fonts");
    await ensureArabicFonts();
  }
  const bytes = buildPdfBytes(doc);
  return new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
}

/**
 * Print: the same file as Download, opened in a tab so the viewer's own
 * print is one click. The tab is opened on the tap, before the file is
 * built, so the browser allows it; on a touch WebKit device, or when
 * tabs are refused, the file is handed over as a download instead.
 */
export async function printPdf(doc: PdfDoc, filename?: string)
  : Promise<void> {
  const name = filename ?? pdfName(doc);
  const tab = touchWebKit() || typeof window === "undefined" ? null
    : window.open("", "_blank");
  let blob: Blob;
  try {
    blob = await buildPdf(doc);
  } catch (err) {
    tab?.close();
    throw err;
  }
  if (tab === null) {
    await savePdf(blob, name);
    return;
  }
  tab.opener = null;
  const url = URL.createObjectURL(blob);
  tab.location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), KEEP_URL_MS);
}

/** Builds the file and hands it to the viewer (an anchor download). */
export async function downloadPdf(doc: PdfDoc, filename?: string)
  : Promise<void> {
  const blob = await buildPdf(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename ?? pdfName(doc);
  a.rel = "noopener";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
