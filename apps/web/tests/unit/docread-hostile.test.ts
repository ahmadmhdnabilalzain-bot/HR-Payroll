// @vitest-environment node
import { deflateRawSync, deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { DemoDocumentReader } from "../../src/docread/reader";
import { readPdf, MAX_PAGES } from "../../src/docread/pdf-read";
import { readZip } from "../../src/docread/zip";
import { crc32 } from "../../src/lib/xlsx";

const enc = new TextEncoder();
const reader = new DemoDocumentReader();

describe("hostile PDFs fail fast", () => {
  it("a self-referencing Kids tree ends", async () => {
    const pdf = enc.encode("%PDF-1.4\n1 0 obj\n<< /Type /Pages /Kids " +
      "[1 0 R 1 0 R 2 0 R] /Count 3 >>\nendobj\n2 0 obj\n<< /Type /Pages " +
      "/Parent 1 0 R /Kids [1 0 R 2 0 R] >>\nendobj\n3 0 obj\n<< /Type " +
      "/Page /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 30 >>\n" +
      "stream\nBT /F1 10 Tf 5 5 Td (Hi) Tj ET\nendstream\nendobj\n");
    const t = Date.now();
    const r = await readPdf(pdf);
    expect(Date.now() - t).toBeLessThan(2000);
    expect(r.ok === false || r.pages.length <= MAX_PAGES).toBe(true);
  });

  it("thousands of tiny streams are refused", async () => {
    let s = "%PDF-1.4\n";
    for (let i = 1; i <= 3000; i++) {
      s += `${i} 0 obj\n<< /Length 4 >>\nstream\nBT ET\nendstream\n` +
        "endobj\n";
    }
    const r = await readPdf(enc.encode(s));
    expect(r.ok).toBe(false);
  });

  it("more pages than the cap are refused", async () => {
    let s = "%PDF-1.4\n";
    for (let i = 1; i <= MAX_PAGES + 5; i++) {
      s += `${i} 0 obj\n<< /Type /Page /MediaBox [0 0 5 5] >>\nendobj\n`;
    }
    const r = await readPdf(enc.encode(s));
    expect(r.ok).toBe(false);
  });

  it("a compression bomb stream is refused", async () => {
    const z = deflateSync(Buffer.alloc(30_000_000, 0x20));
    const head = enc.encode("%PDF-1.4\n1 0 obj\n<< /Type /Page " +
      "/Contents 2 0 R >>\nendobj\n2 0 obj\n<< /Length " + z.length +
      " /Filter /FlateDecode >>\nstream\n");
    const out = new Uint8Array(head.length + z.length + 20);
    out.set(head); out.set(z, head.length);
    out.set(enc.encode("\nendstream\nendobj\n"), head.length + z.length);
    const r = await reader.read({ bytes: out, mime: "application/pdf",
      name: "a.pdf" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain("I could not read this file");
  });

  it("many references to one big stream do not multiply", async () => {
    const z = deflateSync(Buffer.alloc(1_500_000, 0x20));
    const kids = Array(30).fill("3 0 R").join(" ");
    const head = enc.encode("%PDF-1.4\n1 0 obj\n<< /Type /Page /Contents " +
      `[${kids}] >>\nendobj\n3 0 obj\n<< /Length ${z.length} /Filter ` +
      "/FlateDecode >>\nstream\n");
    const out = new Uint8Array(head.length + z.length + 20);
    out.set(head); out.set(z, head.length);
    out.set(enc.encode("\nendstream\nendobj\n"), head.length + z.length);
    const t = Date.now();
    await readPdf(out);
    expect(Date.now() - t).toBeLessThan(5000);
  });
});

function zipOf(name: string, data: Buffer, declared?: number): Uint8Array {
  const raw = deflateRawSync(data);
  const nm = Buffer.from(name);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8);
  local.writeUInt32LE(crc32(data), 14); local.writeUInt32LE(raw.length, 18);
  local.writeUInt32LE(declared ?? data.length, 22);
  local.writeUInt16LE(nm.length, 26);
  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10);
  cd.writeUInt32LE(crc32(data), 16); cd.writeUInt32LE(raw.length, 20);
  cd.writeUInt32LE(declared ?? data.length, 24);
  cd.writeUInt16LE(nm.length, 28);
  const lo = Buffer.concat([local, nm, raw]);
  const cdir = Buffer.concat([cd, nm]);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10); end.writeUInt32LE(cdir.length, 12);
  end.writeUInt32LE(lo.length, 16);
  return new Uint8Array(Buffer.concat([lo, cdir, end]));
}

describe("hostile zips", () => {
  it("a traversal name is skipped", async () => {
    const r = await readZip(zipOf("../evil.pdf", Buffer.from("x")));
    expect(r.ok && r.files.length === 0 && r.skipped.length === 1)
      .toBe(true);
  });
  it("a huge declared size is skipped without inflating", async () => {
    const r = await readZip(zipOf("a.pdf", Buffer.from("x"), 900_000_000));
    expect(r.ok && r.files.length === 0).toBe(true);
    if (r.ok) expect(r.skipped[0]!.why).toContain("larger");
  });
  it("a bomb whose declared size lies is skipped", async () => {
    const r = await readZip(zipOf("a.pdf", Buffer.alloc(40_000_000, 1),
      100));
    expect(r.ok && r.files.length === 0).toBe(true);
  });
  it("too many entries are refused", async () => {
    const b = zipOf("a.pdf", Buffer.from("x"));
    const v = new DataView(b.buffer, b.byteOffset, b.length);
    v.setUint16(b.length - 22 + 10, 500, true);
    const r = await readZip(b);
    expect(r.ok).toBe(false);
  });
});
