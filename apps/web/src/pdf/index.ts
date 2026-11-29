/**
 * The shared PDF generator (DEMO.md, "PDF documents"). The writer
 * loads in its own chunk on first use; nothing here reaches the
 * network. Screens use <DownloadPdf> or usePdfDoc so the viewer's
 * hidden amounts and the IT role reach the file.
 */

export type {
  PdfAlign, PdfCell, PdfDoc, PdfKind, PdfSection, PdfSigner, PdfTable,
} from "./types";
export { DownloadPdf, PrintPdf, usePdfDoc, withViewer }
  from "./DownloadPdf";
export { LETTERHEAD } from "./letterhead";
export { pdfName, reportPdf } from "./report";
export { buildPdf, downloadPdf, printPdf } from "./make";
