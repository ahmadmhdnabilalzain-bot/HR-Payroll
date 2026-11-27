import type { PdfDoc } from "./types";
import { pdfName } from "./report";

/** The file as a Blob (application/pdf). */
export async function buildPdf(doc: PdfDoc): Promise<Blob> {
  const { buildPdfBytes } = await import("./engine/layout");
  const bytes = buildPdfBytes(doc);
  return new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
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
