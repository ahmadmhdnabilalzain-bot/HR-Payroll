import { describe, expect, it } from "vitest";
import { runChecks } from "../../src/einvoice/checks";
import { companyOf, docsOf } from "../../src/einvoice/docs";
import { checksumOf, esc, makeFile, NOTICE, selectDocs, toJson, toXml,
  verifies } from "../../src/einvoice/exportFile";
import { PAYABLES_INITIAL } from "../../src/payables/model";
import { reduceEinv } from "../../src/einvoice/state";
import { EINV_INITIAL, whyNotLog } from "../../src/einvoice/model";

const TODAY = "2026-10-27";
const docs = docsOf(PAYABLES_INITIAL, companyOf("Demo Company LLC"));
const checked = runChecks(docs, TODAY);
const all = { scope: "all", onlyPassing: false, asOf: TODAY } as const;

describe("the structured export", () => {
  it("is the same bytes every time, whatever order the data came in",
    () => {
      const again = runChecks([...docs].reverse(), TODAY);
      expect(toJson(checked, all)).toBe(toJson(checked, all));
      expect(toJson(again, all)).toBe(toJson(checked, all));
      expect(toXml(again, all)).toBe(toXml(checked, all));
      expect(makeFile(checked, "json", all).checksum)
        .toBe(makeFile(again, "json", all).checksum);
    });

  it("orders sales before supplier bills, then by date and number",
    () => {
      const ids = selectDocs(checked, all).map((d) => d.id);
      const kinds = selectDocs(checked, all).map((d) => d.kind);
      expect(kinds.indexOf("supplier")).toBe(kinds.lastIndexOf("sales") + 1);
      expect(ids[0]).toBe("si-SI-2026-0001");
    });

  it("holds the schema, the plain statement and whole-fils integers", () => {
    const j = JSON.parse(toJson(checked, all)) as {
      schema: string; schemaVersion: string; notice: string;
      invoices: { totals: { netFils: number; grossFils: number };
        lines: { netFils: number }[];
        checks: { id: string; passed: boolean }[] }[] };
    expect(j.schema).toBe("mubinflow.invoice-export");
    expect(j.schemaVersion).toBe("1.0");
    expect(j.notice).toBe(NOTICE);
    expect(j.notice).toMatch(/Not an authority format/);
    expect(j.invoices).toHaveLength(docs.length);
    for (const i of j.invoices) {
      expect(Number.isInteger(i.totals.netFils)).toBe(true);
      expect(i.checks.map((k) => k.id)).toEqual(["fields", "trn", "vat",
        "numbering", "dates"]);
    }
    const first = j.invoices[0]!;
    expect(first.totals.netFils).toBe(1_200_000);
    expect(first.totals.grossFils).toBe(1_260_000);
    // No decimal point in any money figure.
    expect(toJson(checked, all)).not.toMatch(/Fils": \d+\.\d/);
  });

  it("writes XML that escapes text and ends in a line feed", () => {
    const x = toXml(checked, all);
    expect(x.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n'))
      .toBe(true);
    expect(x.endsWith("</InvoiceExport>\n")).toBe(true);
    expect(x).toContain('xmlns="urn:mubinflow:invoice-export:1"');
    expect(esc('A & B <c> "d" \'e\'')).toBe(
      "A &amp; B &lt;c&gt; &quot;d&quot; &apos;e&apos;");
    expect(esc("a\u0001b")).toBe("ab");
    expect((x.match(/<Invoice /g) ?? []).length).toBe(docs.length);
  });

  it("filters by kind and by passing", () => {
    expect(selectDocs(checked, { ...all, scope: "sales" }).every((d) =>
      d.kind === "sales")).toBe(true);
    const ok = selectDocs(checked, { ...all, onlyPassing: true });
    const bad = new Set(checked.findings.map((f) => f.docId));
    expect(ok.length).toBe(checked.clean);
    expect(ok.every((d) => !bad.has(d.id))).toBe(true);
  });

  it("names the file after the choice and the day", () => {
    expect(makeFile(checked, "xml", { ...all, scope: "sales",
      onlyPassing: true }).name).toBe(
      "invoice-export-sales-passing-2026-10-27.xml");
  });
});

describe("the checksum", () => {
  it("is SHA-256 of the exact bytes (known vector)", () => {
    expect(checksumOf(new TextEncoder().encode("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("verifies the file it was made for, and no other", () => {
    const m = makeFile(checked, "json", all);
    expect(m.checksum).toMatch(/^[0-9a-f]{64}$/);
    expect(verifies(m.bytes, m.checksum)).toBe(true);
    expect(verifies(m.bytes, ` ${m.checksum.toUpperCase()}\n`)).toBe(true);
    const changed = new TextEncoder().encode(`${m.text} `);
    expect(verifies(changed, m.checksum)).toBe(false);
    expect(verifies(m.bytes, m.checksum.slice(1))).toBe(false);
    expect(verifies(m.bytes, "")).toBe(false);
  });

  it("changes when one invoice changes", () => {
    const other = docs.map((d, i) => i === 0 ? { ...d, number: "X" } : d);
    expect(makeFile(runChecks(other, TODAY), "json", all).checksum)
      .not.toBe(makeFile(checked, "json", all).checksum);
  });
});

describe("the export log", () => {
  const entry = { kind: "export", format: "json", scope: "all",
    onlyPassing: false, invoices: 3, file: "a.json", checksum: "a".repeat(64),
    bytes: 10, by: "emp-1", on: TODAY } as const;

  it("only adds, numbering as it goes", () => {
    const s1 = reduceEinv({ einvoice: EINV_INITIAL },
      { type: "einv-log", entry });
    const s2 = reduceEinv(s1, { type: "einv-log", entry });
    expect(s2.einvoice.log.map((e) => e.seq)).toEqual([1, 2]);
    expect(s2.einvoice.next).toBe(3);
  });

  it("refuses a bad checksum, a bad name and a PDF with a checksum", () => {
    const s = { einvoice: EINV_INITIAL };
    expect(whyNotLog({ ...entry, checksum: "zz" })).toBe("bad-checksum");
    expect(whyNotLog({ ...entry, file: "../x" })).toBe("bad-file");
    expect(whyNotLog({ ...entry, format: "pdf" })).toBe("bad-checksum");
    expect(whyNotLog({ ...entry, format: "pdf", checksum: "" })).toBeNull();
    expect(reduceEinv(s, { type: "einv-log", entry: { ...entry,
      checksum: "zz" } })).toBe(s);
  });
});
