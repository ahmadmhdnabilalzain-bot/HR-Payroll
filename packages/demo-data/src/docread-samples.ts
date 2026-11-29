import { activeWorkforce } from "./workforce";

/**
 * Sample documents for the document reader: FICTIONAL suppliers,
 * invoice numbers, TRNs and account numbers. Each sample is a real,
 * uncompressed text PDF written here, so the reader parses it through
 * the same bytes path as any file a person drops. The "expected" block
 * is what the sample was generated from: the test checks that reading
 * the bytes gives these values back. Nothing here is read by the
 * reader by name.
 */
export interface SampleLine { description: string; qty: number;
  unitFils: bigint }

export interface SampleInvoice {
  id: string;
  /** What the picker says. */
  title: string;
  fileName: string;
  supplier: string;
  address: string;
  trn: string;
  /** How the TRN is labelled on this supplier's paper. */
  trnLabel: string;
  number: string;
  issued: string;
  due: string;
  po: string | null;
  iban: string;
  lines: SampleLine[];
  /** What the paper prints as the total; differs from the sum when the
   * supplier made a mistake. */
  printedTotalFils: bigint | null;
  /** An extra line printed on the paper (a copy mark, a plate). */
  extra: string | null;
}

const f = (aed: number, fils = 0): bigint => BigInt(aed) * 100n +
  BigInt(fils);

const IT: SampleInvoice = {
  id: "it-monitors", title: "IT supplier: four monitors",
  fileName: "gulf-peak-monitors.pdf",
  supplier: "Gulf Peak Technology Trading LLC",
  address: "Office 1204, Business Tower, Khalifa Street, Abu Dhabi",
  trn: "100234567800003", trnLabel: "TRN",
  number: "GP-2026-0412", issued: "2026-11-12", due: "2026-12-12",
  po: "PO-IT-2026-118", iban: "AE070331234567890123456",
  lines: [
    { description: "Vista 27-inch monitor", qty: 4, unitFils: f(1150) },
    { description: "HDMI cable 2 m", qty: 4, unitFils: f(35) },
    { description: "Delivery and set-up", qty: 1, unitFils: f(250) },
  ], printedTotalFils: null, extra: null,
};

export const SAMPLE_INVOICES: readonly SampleInvoice[] = [
  IT,
  { id: "pro-fees", title: "PRO fee invoice: visa renewals",
    fileName: "harbour-gate-fees.pdf",
    supplier: "Harbour Gate Document Services LLC",
    address: "Shop 7, Al Najda Street, Abu Dhabi",
    trn: "100345678900003", trnLabel: "Tax Registration No",
    number: "HG-26-1187", issued: "2026-11-15", due: "2026-12-15",
    po: null, iban: "AE460261234567890123456",
    lines: [
      { description: "Visa renewal: typing and submission", qty: 3,
        unitFils: f(320) },
      { description: "Medical and ID processing fee", qty: 3,
        unitFils: f(180) },
      { description: "Courier", qty: 1, unitFils: f(45) },
    ], printedTotalFils: null, extra: null },
  { id: "garage", title: "Garage repair: brakes",
    fileName: "al-noor-garage.pdf",
    supplier: "Al Noor Auto Garage LLC",
    address: "Industrial Area 4, Mussafah, Abu Dhabi",
    trn: "100456789000003", trnLabel: "VAT Reg No",
    number: "AN-77214", issued: "2026-11-09", due: "2026-11-30",
    po: null, iban: "AE330351234567890123456",
    lines: [
      { description: "Brake pads, front set", qty: 1, unitFils: f(640) },
      { description: "Brake disc skim", qty: 2, unitFils: f(120) },
      { description: "Labour (hours)", qty: 3, unitFils: f(95) },
      { description: "Engine oil and filter", qty: 1, unitFils: f(210) },
    ], printedTotalFils: null, extra: "Vehicle: see job card 5521" },
  { id: "stationery", title: "Stationery supplier",
    fileName: "desert-rose-stationery.pdf",
    supplier: "Desert Rose Stationery Trading",
    address: "Shop 12, Hamdan Street, Abu Dhabi",
    trn: "100567890100003", trnLabel: "TRN",
    number: "DR-5530", issued: "2026-11-18", due: "2026-12-18",
    po: null, iban: "AE280211234567890123456",
    lines: [
      { description: "A4 paper, box of 5 reams", qty: 10,
        unitFils: f(92) },
      { description: "Ballpoint pens, box of 50", qty: 6,
        unitFils: f(24, 50) },
      { description: "Toner cartridge", qty: 2, unitFils: f(310) },
    ], printedTotalFils: null, extra: null },
  { ...IT, id: "it-monitors-copy",
    title: "Duplicate of the monitor invoice",
    fileName: "gulf-peak-monitors-copy.pdf", extra: "Customer copy" },
  { id: "wrong-total", title: "Invoice with a wrong total",
    fileName: "blue-dune-furniture.pdf",
    supplier: "Blue Dune Office Furniture LLC",
    address: "Warehouse 3, Al Markaz, Abu Dhabi",
    trn: "100678901200003", trnLabel: "TRN",
    number: "BD-0981", issued: "2026-11-20", due: "2026-12-20",
    po: null, iban: "AE510261234567890123457",
    lines: [
      { description: "Task chair", qty: 2, unitFils: f(780) },
      { description: "Desk lamp", qty: 2, unitFils: f(95) },
    ], printedTotalFils: f(1937, 50), extra: null },
];

/** What a sample was generated from, as the reader should give it. */
export function expectedOf(s: SampleInvoice): {
  subtotal: bigint; vat: bigint; total: bigint; printedTotal: bigint;
} {
  const subtotal = s.lines.reduce((a, l) => a + BigInt(l.qty) * l.unitFils,
    0n);
  const vat = (subtotal * 5n + 50n) / 100n;
  const total = subtotal + vat;
  return { subtotal, vat, total, printedTotal: s.printedTotalFils ?? total };
}

export const fmtFils = (n: bigint): string =>
  `${(n / 100n).toString().replace(/\B(?=(\d{3})+$)/g, ",")}.` +
  (n % 100n).toString().padStart(2, "0");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
/** 2026-11-12 as "12 Nov 2026". */
export const printDate = (iso: string): string => {
  const [y, m, d] = iso.split("-");
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
};

interface Op { x: number; y: number; size: number; text: string;
  bold?: boolean }

const PAGE_H = 841.89;
const esc = (s: string): string => s.replace(/[\\()]/g, (c) => `\\${c}`);

/** One page of text operators as an uncompressed PDF file. */
export function textPdf(pages: readonly (readonly Op[])[]): Uint8Array {
  const objs: string[] = [];
  const n = pages.length;
  // 1 catalog, 2 pages, 3 and 4 fonts, then page and stream pairs.
  objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objs[2] = `<< /Type /Pages /Kids [${pages.map((_, i) =>
    `${5 + i * 2} 0 R`).join(" ")}] /Count ${n} >>`;
  objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica " +
    "/Encoding /WinAnsiEncoding >>";
  objs[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold " +
    "/Encoding /WinAnsiEncoding >>";
  pages.forEach((ops, i) => {
    const body = ops.map((o) => `BT /${o.bold === true ? "F2" : "F1"} ` +
      `${o.size} Tf ${o.x.toFixed(2)} ${(PAGE_H - o.y).toFixed(2)} Td ` +
      `(${esc(o.text)}) Tj ET`).join("\n");
    objs[5 + i * 2] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
      `595.28 ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> ` +
      `>> /Contents ${6 + i * 2} 0 R >>`;
    objs[6 + i * 2] = `<< /Length ${body.length} >>\nstream\n${body}\n` +
      "endstream";
  });
  let out = "%PDF-1.4\n";
  const at: number[] = [];
  for (let k = 1; k < objs.length; k++) {
    at[k] = out.length;
    out += `${k} 0 obj\n${objs[k]}\nendobj\n`;
  }
  const xref = out.length;
  out += `xref\n0 ${objs.length}\n0000000000 65535 f \n`;
  for (let k = 1; k < objs.length; k++) {
    out += `${String(at[k]).padStart(10, "0")} 00000 n \n`;
  }
  out += `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n` +
    `${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let k = 0; k < out.length; k++) bytes[k] = out.charCodeAt(k) & 255;
  return bytes;
}

/** The invoice as a one-page text PDF. */
export function invoicePdf(s: SampleInvoice): Uint8Array {
  const e = expectedOf(s);
  const ops: Op[] = [
    { x: 50, y: 62, size: 18, text: s.supplier, bold: true },
    { x: 50, y: 78, size: 9, text: s.address },
    { x: 50, y: 91, size: 9, text: `${s.trnLabel}: ${s.trn}` },
    { x: 400, y: 62, size: 14, text: "TAX INVOICE", bold: true },
    { x: 400, y: 82, size: 10, text: `Invoice No: ${s.number}` },
    { x: 400, y: 96, size: 10, text: `Invoice date: ${printDate(s.issued)}` },
    { x: 400, y: 110, size: 10, text: `Due date: ${printDate(s.due)}` },
  ];
  if (s.po !== null) {
    ops.push({ x: 400, y: 124, size: 10, text: `PO: ${s.po}` });
  }
  ops.push({ x: 50, y: 138, size: 10,
    text: `Bill to: ${activeWorkforce().identity.name}` });
  if (s.extra !== null) {
    ops.push({ x: 50, y: 152, size: 9, text: s.extra });
  }
  const head = 180;
  ops.push({ x: 50, y: head, size: 9, text: "Description", bold: true },
    { x: 330, y: head, size: 9, text: "Qty", bold: true },
    { x: 380, y: head, size: 9, text: "Unit price", bold: true },
    { x: 480, y: head, size: 9, text: "Amount", bold: true });
  let y = head + 18;
  for (const l of s.lines) {
    ops.push({ x: 50, y, size: 10, text: l.description },
      { x: 330, y, size: 10, text: String(l.qty) },
      { x: 380, y, size: 10, text: fmtFils(l.unitFils) },
      { x: 480, y, size: 10, text: fmtFils(BigInt(l.qty) * l.unitFils) });
    y += 16;
  }
  y += 10;
  ops.push({ x: 380, y, size: 10, text: "Subtotal" },
    { x: 480, y, size: 10, text: fmtFils(e.subtotal) });
  y += 16;
  ops.push({ x: 380, y, size: 10, text: "VAT 5%" },
    { x: 480, y, size: 10, text: fmtFils(e.vat) });
  y += 16;
  ops.push({ x: 380, y, size: 10, text: "Total (AED)", bold: true },
    { x: 480, y, size: 10, text: fmtFils(e.printedTotal), bold: true });
  y += 40;
  ops.push({ x: 50, y, size: 10, text: "Bank details", bold: true },
    { x: 50, y: y + 14, size: 10, text: "Bank: Example Bank (fictional)" },
    { x: 50, y: y + 28, size: 10, text: `IBAN: ${s.iban.replace(
      /(.{4})/g, "$1 ").trim()}` },
    { x: 50, y: y + 52, size: 9, text: "Payment terms: 30 days" });
  return textPdf([ops]);
}

export interface SampleFine { number: string; plate: string; at: string;
  place: string; offence: string; amountFils: bigint; points: number;
  authority: string }

/** A fine notice as a text PDF (the fields come from a seeded fine). */
export function finePdf(s: SampleFine): Uint8Array {
  const [d, t] = s.at.split("T");
  return textPdf([[
    { x: 50, y: 62, size: 18, text: s.authority, bold: true },
    { x: 50, y: 90, size: 14, text: "TRAFFIC FINE NOTICE", bold: true },
    { x: 50, y: 130, size: 11, text: `Notice No: ${s.number}` },
    { x: 50, y: 148, size: 11, text: `Plate: ${s.plate}` },
    { x: 50, y: 166, size: 11,
      text: `Offence date and time: ${printDate(d!)} ${t}` },
    { x: 50, y: 184, size: 11, text: `Place: ${s.place}` },
    { x: 50, y: 202, size: 11, text: `Offence: ${s.offence}` },
    { x: 50, y: 220, size: 11, text: `Black points: ${s.points}` },
    { x: 50, y: 250, size: 12, text: `Fine amount: AED ${fmtFils(
      s.amountFils)}`, bold: true },
  ]]);
}

export interface SamplePaper { kind: "Residence visa" | "Emirates ID" |
  "Passport" | "Labour card"; holder: string; number: string;
  issued: string; expires: string }

/** A copy of an identity paper as a text PDF. */
export function paperPdf(s: SamplePaper): Uint8Array {
  return textPdf([[
    { x: 50, y: 62, size: 14, text: "UNITED ARAB EMIRATES", bold: true },
    { x: 50, y: 90, size: 16, text: s.kind.toUpperCase(), bold: true },
    { x: 50, y: 130, size: 11, text: `Full name: ${s.holder}` },
    { x: 50, y: 148, size: 11, text: `Permit No: ${s.number}` },
    { x: 50, y: 166, size: 11, text: `Issued on: ${printDate(
      s.issued)}` },
    { x: 50, y: 184, size: 11, text: `Expires on: ${printDate(
      s.expires)}` },
    { x: 50, y: 230, size: 9, text: "Sample copy. Fictional details." },
  ]]);
}
