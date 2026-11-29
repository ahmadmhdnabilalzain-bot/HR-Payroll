// @vitest-environment node
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import {
  expectedOf, finePdf, fmtFils, invoicePdf, paperPdf, SAMPLE_INVOICES,
  textPdf,
} from "@payroll/demo-data";
import { DemoDocumentReader } from "../../src/docread/reader";
import { readPdf } from "../../src/docread/pdf-read";
import type { ReadResult } from "../../src/docread/types";

const reader = new DemoDocumentReader();
const readBytes = (bytes: Uint8Array, mime = "application/pdf",
  name = "x.pdf"): Promise<ReadResult> => reader.read({ bytes, mime, name });
const val = (r: ReadResult, k: string): string | undefined =>
  r.ok ? r.fields.find((f) => f.key === k)?.value : undefined;

describe("sample invoices parse to the fields they were made from", () => {
  for (const s of SAMPLE_INVOICES) {
    it(s.id, async () => {
      const r = await readBytes(invoicePdf(s));
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      const e = expectedOf(s);
      expect(r.docClass).toBe("invoice");
      expect(val(r, "supplier")).toBe(s.supplier);
      expect(val(r, "trn")).toBe(s.trn);
      expect(val(r, "number")).toBe(s.number);
      expect(val(r, "issueDate")).toBe(s.issued);
      expect(val(r, "dueDate")).toBe(s.due);
      expect(val(r, "iban")).toBe(s.iban);
      expect(val(r, "currency")).toBe("AED");
      expect(val(r, "subtotal")).toBe(fmtFils(e.subtotal));
      expect(val(r, "vat")).toBe(fmtFils(e.vat));
      expect(val(r, "total")).toBe(fmtFils(e.printedTotal));
      expect(val(r, "po")).toBe(s.po ?? undefined);
      expect(r.lines).toHaveLength(s.lines.length);
      expect(r.lines.map((l) => l.description)).toEqual(
        s.lines.map((l) => l.description));
      expect(r.lines.map((l) => l.qty)).toEqual(
        s.lines.map((l) => String(l.qty)));
      // Every field carries a box on the page.
      expect(r.fields.every((f) => f.region !== null)).toBe(true);
    });
  }

  it("the wrong total is marked unsure; a right one is sure", async () => {
    const bad = SAMPLE_INVOICES.find((x) => x.id === "wrong-total")!;
    const good = SAMPLE_INVOICES.find((x) => x.id === "stationery")!;
    const rb = await readBytes(invoicePdf(bad));
    const rg = await readBytes(invoicePdf(good));
    if (!rb.ok || !rg.ok) throw new Error("not read");
    expect(rb.fields.find((f) => f.key === "total")!.confidence)
      .toBe("unsure");
    expect(rg.fields.find((f) => f.key === "total")!.confidence)
      .toBe("sure");
    expect(rg.fields.find((f) => f.key === "number")!.confidence)
      .toBe("sure");
  });
});

describe("the fine notice and the paper copy parse to what they hold",
  () => {
    it("a fine notice", async () => {
      const r = await readBytes(finePdf({ number: "ADP-26-0041948",
        plate: "Abu Dhabi 12 / 48213", at: "2026-10-18T18:42",
        place: "Khalidiya", offence: "Speeding", amountFils: 70000n,
        points: 4, authority: "Abu Dhabi Police" }));
      if (!r.ok) throw new Error("not read");
      expect(r.docClass).toBe("fine-notice");
      expect(val(r, "noticeNumber")).toBe("ADP-26-0041948");
      expect(val(r, "plate")).toBe("Abu Dhabi 12 / 48213");
      expect(val(r, "offenceDate")).toBe("2026-10-18");
      expect(val(r, "amount")).toBe("700.00");
      expect(val(r, "place")).toBe("Khalidiya");
    });
    it("a visa copy", async () => {
      const r = await readBytes(paperPdf({ kind: "Residence visa",
        holder: "Test Holder", number: "201/2026/4477310",
        issued: "2026-10-27", expires: "2028-10-27" }));
      if (!r.ok) throw new Error("not read");
      expect(r.docClass).toBe("identity-document");
      expect(val(r, "holder")).toBe("Test Holder");
      expect(val(r, "docType")).toBe("Residence visa");
      expect(val(r, "idExpires")).toBe("2028-10-27");
      expect(val(r, "idIssued")).toBe("2026-10-27");
    });
  });

describe("the reader reads what is there, not what a sample is", () => {
  it("a text PDF that is not a sample: missing fields stay empty",
    async () => {
      const pdf = textPdf([[
        { x: 50, y: 60, size: 14, text: "Minutes of the safety meeting" },
        { x: 50, y: 90, size: 10, text: "Present: five people" },
      ]]);
      const r = await readBytes(pdf, "application/pdf", "invoice.pdf");
      expect(r.ok).toBe(true);
      if (!r.ok) return;
      expect(r.docClass).toBe("unknown");
      expect(r.fields).toEqual([]);
      expect(r.lines).toEqual([]);
    });

  it("a renamed file is read by its bytes", async () => {
    const s = SAMPLE_INVOICES[0]!;
    const r = await readBytes(invoicePdf(s), "application/pdf",
      "holiday-photo.pdf");
    expect(val(r, "number")).toBe(s.number);
  });

  it("a PNG answers could-not-read", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a,
      0x0a, 0, 0, 0, 0]);
    const r = await readBytes(png, "image/png", "scan.png");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe("image");
      expect(r.message).toContain("I could not read this file");
    }
  });

  it("a PNG named .pdf is still a picture", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a,
      0x0a, 0, 0, 0, 0]);
    const r = await readBytes(png, "application/pdf", "invoice.pdf");
    expect(r.ok).toBe(false);
  });

  it("text that is not a PDF is refused", async () => {
    const r = await readBytes(new TextEncoder().encode("Invoice No: 1"),
      "application/pdf", "a.pdf");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("not-a-pdf");
  });

  it("an empty file is refused", async () => {
    const r = await readBytes(new Uint8Array(0));
    expect(r.ok).toBe(false);
  });

  it("an encrypted file is refused", async () => {
    const b = invoicePdf(SAMPLE_INVOICES[0]!);
    const txt = new TextDecoder("latin1").decode(b).replace(
      "/Root 1 0 R", "/Root 1 0 R /Encrypt 9 0 R");
    const r = await readBytes(new TextEncoder().encode(txt));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("encrypted");
  });

  it("a composite font with no text map is refused", async () => {
    const pdf = new TextEncoder().encode(
      "%PDF-1.4\n1 0 obj\n<< /Type /Font /Subtype /Type0 /Encoding " +
      "/Identity-H >>\nendobj\n2 0 obj\n<< /Type /Page /MediaBox " +
      "[0 0 595 842] /Contents 3 0 R >>\nendobj\n3 0 obj\n<< /Length 30 " +
      ">>\nstream\nBT /F1 10 Tf 50 700 Td <00480049> Tj ET\nendstream\n" +
      "endobj\n%%EOF");
    const r = await readBytes(pdf);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("unsupported");
  });

  it("a picture-only PDF says it holds no text", async () => {
    const pdf = new TextEncoder().encode(
      "%PDF-1.4\n1 0 obj\n<< /Type /Page /MediaBox [0 0 595 842] " +
      "/Contents 2 0 R /Resources << /XObject << /Im0 3 0 R >> >> >>\n" +
      "endobj\n2 0 obj\n<< /Length 20 >>\nstream\nq 595 0 0 842 0 0 cm " +
      "/Im0 Do Q\nendstream\nendobj\n3 0 obj\n<< /Subtype /Image " +
      "/Width 1 /Height 1 /Length 3 >>\nstream\nabc\nendstream\nendobj\n" +
      "%%EOF");
    const r = await readBytes(pdf);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe("image");
  });
});

/** The same sample with its content stream deflated (as many PDFs are). */
function flateOf(pdf: Uint8Array): Uint8Array {
  const src = new TextDecoder("latin1").decode(pdf);
  const m = /(\d+) 0 obj\n<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/
    .exec(src)!;
  const z = deflateSync(Buffer.from(m[3]!, "latin1"));
  const head = new TextEncoder().encode("%PDF-1.4\n");
  const body = src.slice(src.indexOf("1 0 obj"), m.index);
  const enc = new TextEncoder();
  const parts = [head, enc.encode(body), enc.encode(
    `${m[1]} 0 obj\n<< /Length ${z.length} /Filter /FlateDecode >>\n` +
    "stream\n"), z, enc.encode("\nendstream\nendobj\n%%EOF\n")];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

describe("Flate content streams", () => {
  it("are inflated and read", async () => {
    const s = SAMPLE_INVOICES[0]!;
    const z = flateOf(invoicePdf(s));
    expect(new TextDecoder("latin1").decode(z)).toContain("FlateDecode");
    expect(new TextDecoder("latin1").decode(z)).not.toContain("Tj");
    const r = await readBytes(z);
    expect(r.ok).toBe(true);
    expect(val(r, "number")).toBe(s.number);
    expect(val(r, "total")).toBe(fmtFils(expectedOf(s).total));
  });

  it("a corrupt Flate stream is refused, not invented", async () => {
    const z = flateOf(invoicePdf(SAMPLE_INVOICES[0]!));
    const bad = z.slice();
    const at = new TextDecoder("latin1").decode(bad).indexOf("stream\n") + 12;
    for (let i = 0; i < 6; i++) bad[at + i] = 0xff;
    const r = await readBytes(bad);
    expect(r.ok).toBe(false);
  });

  it("an unknown filter is refused", async () => {
    const src = new TextDecoder("latin1").decode(invoicePdf(
      SAMPLE_INVOICES[0]!)).replace("<< /Length", "<< /Filter /DCTDecode " +
      "/Length");
    const r = await readPdf(new TextEncoder().encode(src));
    expect(r.ok).toBe(false);
  });
});

describe("text operators", () => {
  const one = (ops: string): Uint8Array => new TextEncoder().encode(
    "%PDF-1.4\n1 0 obj\n<< /Type /Font /Subtype /Type1 >>\nendobj\n" +
    "2 0 obj\n<< /Type /Page /MediaBox [0 0 600 800] /Contents 3 0 R >>\n" +
    `endobj\n3 0 obj\n<< /Length ${ops.length} >>\nstream\n${ops}\n` +
    "endstream\nendobj\n%%EOF");

  it("TJ arrays, escapes, hex strings and T*", async () => {
    const r = await readPdf(one("BT /F1 12 Tf 14 TL 50 700 Td " +
      "[(Inv) -20 (oice) -400 (No)] TJ T* (a \\(b\\) \\101) Tj T* " +
      "<4142> Tj ET"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const t = r.pages[0]!.runs.map((x) => x.text);
    expect(t).toEqual(["Invoice No", "a (b) A", "AB"]);
    expect(r.pages[0]!.runs[0]!.y).toBeCloseTo(100);
    expect(r.pages[0]!.runs[1]!.y).toBeCloseTo(114);
  });

  it("Tm and cm place text", async () => {
    const r = await readPdf(one("q 1 0 0 1 10 20 cm BT /F1 10 Tf " +
      "1 0 0 1 40 100 Tm (Here) Tj ET Q"));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.pages[0]!.runs[0]!.x).toBeCloseTo(50);
    expect(r.pages[0]!.runs[0]!.y).toBeCloseTo(800 - 120);
  });
});
