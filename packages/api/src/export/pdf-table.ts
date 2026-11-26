import { createRequire } from "node:module";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

/**
 * In-process table PDFs (payslips, report exports, inspection pack):
 * pdfkit with DejaVu Sans embedded, A4, landscape above 6 columns, the
 * header row repeated on every page. English only until Arabic text
 * has native review (Ruling 22). The QR code is drawn as filled
 * squares from the matrix, error correction level M.
 */
export interface TableDoc {
  title: string;
  meta: [string, string][];
  columns: { label: string; align: "left" | "right"; width: number }[];
  rows: string[][];
  notes: string[];
  qr?: { text: string; caption: string };
}

const FONT = createRequire(import.meta.url)
  .resolve("dejavu-fonts-ttf/ttf/DejaVuSans.ttf");
const BOLD = createRequire(import.meta.url)
  .resolve("dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf");
const MARGIN = 40;
const ROW_H = 16;

type Doc = InstanceType<typeof PDFDocument>;

function widths(doc: Doc, t: TableDoc): number[] {
  const usable = doc.page.width - 2 * MARGIN;
  const sum = t.columns.reduce((n, c) => n + c.width, 0) || 1;
  return t.columns.map((c) => (c.width / sum) * usable);
}

function drawRow(doc: Doc, t: TableDoc, cells: string[], w: number[],
  bold: boolean): void {
  if (doc.y + ROW_H > doc.page.height - MARGIN) {
    doc.addPage();
    if (!bold) drawRow(doc, t, t.columns.map((c) => c.label), w, true);
  }
  const y = doc.y;
  let x = MARGIN;
  doc.font(bold ? "bold" : "body").fontSize(8);
  t.columns.forEach((c, i) => {
    doc.text(cells[i] ?? "", x + 2, y + 3, { width: w[i]! - 4,
      align: c.align, lineBreak: false, ellipsis: true });
    x += w[i]!;
  });
  doc.moveTo(MARGIN, y + ROW_H).lineTo(x, y + ROW_H).lineWidth(0.3)
    .strokeColor("#999999").stroke();
  doc.x = MARGIN;
  doc.y = y + ROW_H;
}

function drawQr(doc: Doc, qr: NonNullable<TableDoc["qr"]>): void {
  const m = QRCode.create(qr.text, { errorCorrectionLevel: "M" }).modules;
  const cell = 2;
  const size = m.size * cell;
  if (doc.y + size + 40 > doc.page.height - MARGIN) doc.addPage();
  const x0 = MARGIN;
  const y0 = doc.y + 8;
  for (let r = 0; r < m.size; r++) {
    for (let c = 0; c < m.size; c++) {
      if (m.get(r, c)) doc.rect(x0 + c * cell, y0 + r * cell, cell, cell);
    }
  }
  doc.fillColor("#000000").fill();
  doc.font("body").fontSize(8).text(qr.caption, x0, y0 + size + 6,
    { width: doc.page.width - 2 * MARGIN });
}

function header(doc: Doc, t: TableDoc): void {
  doc.font("bold").fontSize(14).text(t.title, MARGIN, MARGIN);
  doc.moveDown(0.5);
  for (const [k, v] of t.meta) {
    doc.font("body").fontSize(9).text(`${k}: ${v}`);
  }
  doc.moveDown(0.5);
}

function collect(doc: Doc): Promise<Uint8Array> {
  const parts: Buffer[] = [];
  doc.on("data", (b: Buffer) => parts.push(b));
  return new Promise((resolve, reject) => {
    doc.on("end", () => resolve(new Uint8Array(Buffer.concat(parts))));
    doc.on("error", reject);
  });
}

export async function renderTablePdf(t: TableDoc, createdAt: Date)
  : Promise<Uint8Array> {
  const doc = new PDFDocument({ size: "A4", margin: MARGIN,
    layout: t.columns.length > 6 ? "landscape" : "portrait",
    info: { Title: t.title, CreationDate: createdAt,
      ModDate: createdAt, Producer: "payroll" } });
  const done = collect(doc);
  doc.registerFont("body", FONT);
  doc.registerFont("bold", BOLD);
  header(doc, t);
  const w = widths(doc, t);
  drawRow(doc, t, t.columns.map((c) => c.label), w, true);
  for (const r of t.rows) drawRow(doc, t, r, w, false);
  doc.moveDown(1);
  for (const n of t.notes) {
    doc.font("body").fontSize(8).text(n, MARGIN, doc.y,
      { width: doc.page.width - 2 * MARGIN });
    doc.moveDown(0.3);
  }
  if (t.qr !== undefined) drawQr(doc, t.qr);
  doc.end();
  return done;
}
