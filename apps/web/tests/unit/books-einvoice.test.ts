import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { einvoiceTieOut } from "@payroll/engine";
import { einvoiceAudit } from "../../src/books/einvoice/audit";
import { AREAS } from "../../src/books/einvoice/areas";
import { planImport, readFile, type Host, type Read }
  from "../../src/books/einvoice/read";
import { whyNotEinvoice } from "../../src/books/einvoice/rules";
import { DEMO_FILE, DEMO_FILE_NEW } from "../../src/books/einvoice/samples";
import { WORDS, say, type WordKey } from "../../src/books/einvoice/words";
import type { BooksDraftEvent, BooksEvent } from "../../src/books/types";
import { INITIAL } from "../../src/demo/state";
import { SEED_SUPPLIERS } from "../../src/payables/seed";
import { reducePayables } from "../../src/payables/state";
import { world } from "../../src/payables/world";

// The other folders' pages are built apart; this test needs none.
vi.mock("../../src/books/areas", () => ({ AREAS: [],
  BOOKS_AREA_IDS: [] }));
vi.mock("../../src/books/BooksView", () => ({ BooksView: () => null }));

const host = (): Host => ({ ...INITIAL, role: "hr" });
const suppliers = () => world(host().payables).suppliers;
const ok = (text: string, name = "f.xml"): Read => {
  const r = readFile(text, name, suppliers());
  if (!r.ok) throw new Error(`refused: ${r.code}`);
  return r.value;
};
const OFF = { apply: false, newSupplier: false };
const ME = "emp-028";
const DAY = "2026-10-27";
const run = (h: Host, r: Read, o = OFF) => {
  const p = planImport(r, o, h, ME, DAY);
  return { p, after: p.actions.reduce((x, a) => reducePayables(x, a), h) };
};

describe("the invoice file import", () => {
  it("reads the demo file into the expected draft", () => {
    const r = ok(DEMO_FILE);
    expect(r.number).toBe("GP-DEMO-2041");
    expect(r.issueDate).toBe("2026-10-20");
    expect(r.lines.map((l) => [l.description, l.net, l.vat])).toEqual([
      ["Annual software licence", 100000, 5000],
      ["Training course for two staff", 50000, 2500]]);
    expect(r.stated).toEqual({ net: 150000, vat: 7500, gross: 157500 });
    expect(r.tie.ties).toBe(true);
    const { p, after } = run(host(), r);
    expect(p.ok).toBe(true);
    const bill = world(after.payables).bills.find((x) =>
      x.id === p.billId)!;
    expect(bill.state).toBe("draft");
    expect(bill.source).toBe("reading");
    expect(bill.fileHash).toBe(r.digest);
    expect(bill.printedTotal).toBe(157500);
    expect(bill.lines.map((l) => [l.account, l.taxCode])).toEqual([
      ["", "UND"], ["", "UND"]]);
    expect(p.findings.some((f) => f.code === "LINES_NOT_TOTAL")).toBe(false);
  });

  it("suggests only from the chart and the standard rate, off by default",
    () => {
      const r = ok(DEMO_FILE);
      expect(r.lines.map((l) => [l.account, l.taxCode]))
        .toEqual([["6120", "SR"], ["5430", "SR"]]);
      const { p, after } = run(host(), r, { apply: true,
        newSupplier: false });
      const bill = world(after.payables).bills.find((x) =>
        x.id === p.billId)!;
      expect(bill.lines.map((l) => [l.account, l.taxCode])).toEqual([
        ["6120", "SR"], ["5430", "SR"]]);
      expect(p.findings.filter((f) => f.severity === "error"))
        .toEqual([]);
    });

  it("matches the supplier by TRN, or offers a new supplier draft", () => {
    const known = ok(DEMO_FILE);
    expect(known.match?.id).toBe(SEED_SUPPLIERS[0]!.id);
    expect(run(host(), known).p.supplierId).toBe(SEED_SUPPLIERS[0]!.id);
    const fresh = ok(DEMO_FILE_NEW);
    expect(fresh.match).toBeNull();
    expect(fresh.newSupplier?.name).toBe("Oasis Print Works LLC");
    const without = run(host(), fresh);
    expect(without.p.supplierId).toBeNull();
    expect(without.p.findings.some((f) => f.code === "NO_SUPPLIER"))
      .toBe(true);
    const withNew = run(host(), fresh, { apply: false, newSupplier: true });
    expect(withNew.p.ok).toBe(true);
    const w = world(withNew.after.payables);
    expect(w.suppliers.find((x) => x.id === withNew.p.supplierId)?.trn)
      .toBe("100311122200003");
    expect(w.bills.find((x) => x.id === withNew.p.billId)?.supplierId)
      .toBe(withNew.p.supplierId);
  });

  it("flags tampered totals", () => {
    const bad = DEMO_FILE.replace("<TaxInclusiveAmount>1575.00",
      "<TaxInclusiveAmount>1675.00")
      .replace("<TaxExclusiveAmount>1500.00",
        "<TaxExclusiveAmount>1400.00");
    const r = ok(bad);
    expect(r.tie.ties).toBe(false);
    expect(r.tie.netTies).toBe(false);
    const codes = run(host(), r).p.findings.map((f) => f.code);
    expect(codes).toContain("LINES_NOT_TOTAL");
    expect(codes).toContain("GROSS_NOT_NET_PLUS_VAT");
  });

  it("flags a duplicate of a bill already on file", () => {
    const r = ok(DEMO_FILE);
    const first = run(host(), r);
    expect(first.p.dups).toEqual([]);
    const second = run(first.after, r);
    const kinds = second.p.dups.map((d) => d.kind);
    expect(kinds).toContain("same-file");
    expect(second.p.count).toBe(second.p.findings.length +
      second.p.dups.length);
  });

  it("never alters an existing bill", () => {
    const h = host();
    const before = JSON.stringify(world(h.payables).bills);
    const r = ok(DEMO_FILE);
    const one = run(h, r);
    const two = run(one.after, r);
    const kept = world(two.after.payables).bills;
    expect(kept.length).toBe(world(h.payables).bills.length + 2);
    expect(JSON.stringify(kept.slice(0, world(h.payables).bills.length)))
      .toBe(before);
    expect(one.p.actions.every((a) => a.type === "pay-bill-save" &&
      a.bill.id === "")).toBe(true);
  });

  it("refuses a type declaration or entities", () => {
    const dtd = "<!DOCTYPE Invoice [<!ENTITY x \"y\">]>\n" +
      DEMO_FILE.replace(/^<\?xml[^>]*>\n/, "");
    const r = readFile(dtd, "x.xml", suppliers());
    expect(r).toMatchObject({ ok: false, code: "XML_DOCTYPE" });
  });

  it("refuses a foreign currency and points to payables extras", () => {
    const r = readFile(DEMO_FILE.replace(">AED<", ">USD<"), "x.xml",
      suppliers());
    expect(r).toMatchObject({ ok: false, code: "FOREIGN_CURRENCY",
      detail: "USD" });
    expect(say("en", "refuse.FOREIGN_CURRENCY", { cur: "USD" }))
      .toMatch(/Only AED files .*Payables extras/);
  });

  it("refuses non-XML, empty, oversize, bad dates and credit notes", () => {
    const code = (t: string) => {
      const r = readFile(t, "x", suppliers());
      return r.ok ? "ok" : r.code;
    };
    expect(code("")).toBe("EMPTY");
    expect(code("{\"a\":1}")).toBe("NOT_XML");
    expect(code("%PDF-1.4 binary")).toBe("NOT_XML");
    expect(code("<Invoice>" + "x".repeat(1_000_001) + "</Invoice>"))
      .toBe("TOO_LARGE");
    expect(code(DEMO_FILE.replace("2026-10-20", "2026-13-45")))
      .toBe("BAD_DATE");
    expect(code(DEMO_FILE.replace(/Invoice>/g, "CreditNote>")
      .replace(/InvoiceLine/g, "CreditNoteLine"))).toBe("CREDIT_NOTE");
    expect(code("<Order><ID>1</ID></Order>")).toBe("XML_NOT_AN_INVOICE");
    expect(code("<Invoice><ID>1</Invoice>")).toBe("XML_SYNTAX");
  });

  it("ties totals in bigint fils", () => {
    const t = einvoiceTieOut({ lines: [{ net: 100n, vat: 5n },
      { net: 50n, vat: null }], stated: { net: 150n, vat: 5n,
      gross: 155n } });
    expect(t).toMatchObject({ linesNet: 150n, linesVat: 5n,
      linesTotal: 155n, ties: true });
    expect(einvoiceTieOut({ lines: [{ net: 1n, vat: 0n }],
      stated: { net: 1n, vat: 0n, gross: 2n } }).ties).toBe(false);
  });
});

const ev = (o: Partial<BooksDraftEvent> = {}): BooksDraftEvent => ({
  kind: "einvoice-import", fileName: "a.xml", supplierId: null,
  billId: "bill-1", findings: 2, digest: "a".repeat(64), by: ME, on: DAY,
  ...o } as BooksDraftEvent);

describe("the import's rules, audit and areas", () => {
  it("allows one clean step and names why not otherwise", () => {
    expect(whyNotEinvoice([], ev())).toBeNull();
    expect(whyNotEinvoice([], ev({ fileName: "" } as never)))
      .toBe("einvoice-name");
    expect(whyNotEinvoice([], ev({ digest: "zz" } as never)))
      .toBe("einvoice-digest");
    expect(whyNotEinvoice([], ev({ findings: -1 } as never)))
      .toBe("einvoice-count");
    const log = [{ ...ev(), seq: 1 }] as BooksEvent[];
    expect(whyNotEinvoice(log, ev())).toBe("einvoice-twice");
    expect(whyNotEinvoice(log, ev({ billId: "bill-2" } as never)))
      .toBeNull();
  });

  it("writes an audit line with no amount, TRN or contents", () => {
    const make = (action: string, area: string, subject: unknown,
      summary: string) => ({ action, area, subject, summary });
    const a = einvoiceAudit(ev(), make as never, "Hana");
    expect(a?.summary).toMatch(/Hana read the file a\.xml into a draft/);
    expect(a?.summary).not.toMatch(/\d{6,}|AED/);
  });

  it("registers one area under books", () => {
    expect(AREAS.map((a) => a.id)).toEqual(["books.import"]);
    expect(AREAS[0]!.route).toEqual({ section: "books",
      rest: ["import"] });
    expect(AREAS[0]!.noIt).toBe(true);
  });
});

const OWN = join(__dirname, "..", "..", "src", "books", "einvoice");
const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
  string]][];
const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
  .map((m) => m[1] ?? "").sort();

describe("the import's words", () => {
  it("has English and Arabic for every key, same placeholders", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === ""]).toEqual([key, false]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
    }
  });

  it("claims nothing about any authority or provider", () => {
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov/i);
    expect(all).not.toMatch(
      /accredit|accepted|certif|complian|keka|issued by/i);
    expect(say("en", "lede")).toBe("Read from a structured invoice file " +
      "into a draft. Nothing is booked until a person checks and signs " +
      "it off.");
    const code = ["words.ts", "Page.tsx", "Result.tsx"].map((f) =>
      readFileSync(join(OWN, f), "utf8")).join("\n");
    expect(code).toMatch(/NEEDS NATIVE REVIEW/);
  });

  it("keeps lines within 80 characters", () => {
    for (const f of ["words.ts", "Page.tsx", "Result.tsx", "read.ts",
      "explain.ts", "rules.ts", "audit.ts", "areas.ts", "samples.ts",
      "events.ts"]) {
      for (const l of readFileSync(join(OWN, f), "utf8").split("\n")) {
        expect([f, l.length <= 80]).toEqual([f, true]);
      }
    }
  });
});
