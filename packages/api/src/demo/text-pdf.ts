import { segmentsText } from "../letters/merge";
import type { PdfRenderer } from "../pdf/renderer";

/**
 * DEMO ONLY: letters seeded for the demo are small files that sniff as
 * PDF and carry the letter as readable text, marked DEMO. No Chrome,
 * no network. A serving app renders with its own renderer.
 */
export function demoPdfRenderer(): PdfRenderer {
  return {
    render: async (p) => new TextEncoder().encode("%PDF-1.4\n" +
      "% DEMO LETTER - fictional data\n% " + JSON.stringify({
        lang: p.lang, heading: p.heading,
        title: segmentsText(p.title),
        paragraphs: p.paragraphs.map(segmentsText),
        watermark: p.watermark ?? "DEMO" }) + "\n%%EOF\n"),
    close: async () => undefined,
  };
}

/** A fake receipt: a PNG header, then the text "DEMO RECEIPT". */
export function demoReceiptPng(n: number): Uint8Array {
  const head = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const text = new TextEncoder().encode(`DEMO RECEIPT ${n}`);
  return new Uint8Array([...head, ...text]);
}

/** A fake scanned document: PDF bytes marked DEMO. */
export function demoDocumentPdf(label: string): Uint8Array {
  return new TextEncoder().encode(`%PDF-1.4\n% DEMO DOCUMENT ${label}\n` +
    "%%EOF\n");
}
