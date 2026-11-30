import { describe, expect, it } from "vitest";
import { runChecks, vatAt, serialOf } from "../../src/einvoice/checks";
import { SEED_SALES, SELLER } from "../../src/einvoice/seed";
import { companyOf, docsOf } from "../../src/einvoice/docs";
import { PAYABLES_INITIAL } from "../../src/payables/model";
import type { Doc } from "../../src/einvoice/model";

const TODAY = "2026-10-27";

const base = (over: Partial<Doc> = {}): Doc => ({ id: "d1",
  kind: "sales", number: "SI-1", issueDate: "2026-10-01",
  dueDate: "2026-10-31", seller: SELLER,
  buyer: { name: "Buyer LLC", trn: "100311122200003" }, currency: "AED",
  lines: [{ description: "Service", net: 100_000, vat: 5_000,
    taxCode: "SR" }], statedTotal: 105_000, href: "#/x", ...over });

const codes = (docs: Doc[]): string[] =>
  runChecks(docs, TODAY).findings.map((f) => f.code);

describe("invoice checks", () => {
  it("passes a clean invoice on every check", () => {
    const c = runChecks([base()], TODAY);
    expect(c.findings).toEqual([]);
    expect(c.clean).toBe(1);
    expect(c.rows.map((r) => [r.check, r.passed, r.failing])).toEqual([
      ["fields", 1, 0], ["trn", 1, 0], ["vat", 1, 0], ["numbering", 1, 0],
      ["dates", 1, 0]]);
  });

  it("flags every missing mandatory field", () => {
    const d = base({ number: "", issueDate: "", seller: { name: "",
      trn: SELLER.trn }, buyer: { name: "", trn: SELLER.trn },
    lines: [{ description: "", net: 0, vat: null, taxCode: "UND" }],
    statedTotal: null });
    expect(codes([d]).filter((x) => !x.startsWith("NUMBER"))).toEqual(
      expect.arrayContaining(["NO_NUMBER", "NO_ISSUE_DATE",
        "NO_SELLER_NAME", "NO_BUYER_NAME", "NO_DESCRIPTION", "LINE_NET",
        "TAX_NOT_DECIDED", "VAT_NOT_ENTERED"]));
    expect(codes([base({ lines: [] })])).toContain("NO_LINES");
  });

  it("holds a TRN to 15 digits, present on both sides", () => {
    const t = (trn: string): string[] => codes([base({
      buyer: { name: "B", trn } })]);
    expect(t("100311122200003")).toEqual([]);
    expect(t("10031112220003")).toEqual(["BUYER_TRN_SHAPE"]);
    expect(t("1003111222000031")).toEqual(["BUYER_TRN_SHAPE"]);
    expect(t("10031112220000A")).toEqual(["BUYER_TRN_SHAPE"]);
    expect(t("")).toEqual(["BUYER_TRN_MISSING"]);
    expect(codes([base({ seller: { name: "S", trn: "" } })]))
      .toEqual(["SELLER_TRN_MISSING"]);
  });

  it("checks tax in whole fils, within one fils of net times rate", () => {
    const line = (net: number, vat: number) => [{ description: "x", net,
      vat, taxCode: "SR" as const }];
    const v = (net: number, vat: number): string[] => codes([base({
      lines: line(net, vat), statedTotal: null })]);
    // 765,050 x 5% = 38,252.5 exactly: either rounding passes.
    expect(v(765_050, 38_252)).toEqual([]);
    expect(v(765_050, 38_253)).toEqual([]);
    expect(v(765_050, 38_251)).toEqual(["VAT_MISMATCH"]);
    expect(v(765_050, 38_254)).toEqual(["VAT_MISMATCH"]);
    expect(v(1_000_000, 40_000)).toEqual(["VAT_MISMATCH"]);
    expect(vatAt(765_050, 500n)).toBe(38_253);
    expect(vatAt(1, 500n)).toBe(0);
    // A huge net stays exact: no float rounding.
    expect(vatAt(999_999_999_999, 500n)).toBe(50_000_000_000);
    expect(vatAt(999_999_999_989, 500n)).toBe(49_999_999_999);
  });

  it("wants no tax on zero, exempt and out of scope lines", () => {
    const z = (vat: number): string[] => codes([base({ lines: [{
      description: "x", net: 100, vat, taxCode: "ZR" }],
    statedTotal: null })]);
    expect(z(0)).toEqual([]);
    expect(z(5)).toEqual(["VAT_NOT_NIL"]);
  });

  it("holds a printed total to net plus tax", () => {
    expect(codes([base({ statedTotal: 105_001 })]))
      .toEqual(["TOTAL_MISMATCH"]);
  });

  it("checks the dates", () => {
    expect(codes([base({ issueDate: "2026-11-15",
      dueDate: "2026-12-15" })])).toEqual(["FUTURE_ISSUE_DATE"]);
    expect(codes([base({ issueDate: "2026-02-30" })]))
      .toEqual(["BAD_ISSUE_DATE"]);
    expect(codes([base({ dueDate: "2026-09-01" })]))
      .toEqual(["DUE_BEFORE_ISSUE"]);
    expect(codes([base({ dueDate: "soon" })])).toEqual(["BAD_DUE_DATE"]);
    expect(codes([base({ dueDate: "" })])).toEqual([]);
  });

  it("flags a gap and a number used twice, never the first of a run",
    () => {
      const mk = (n: string, id: string): Doc => base({ id, number: n });
      const c = runChecks([mk("SI-0001", "a"), mk("SI-0002", "b"),
        mk("SI-0005", "c")], TODAY);
      expect(c.findings).toEqual([expect.objectContaining({
        code: "NUMBER_GAP", docId: "c", n: 2, other: "SI-0003" })]);
      const dup = runChecks([mk("SI-0001", "a"), mk("SI-0001", "b")], TODAY);
      expect(dup.findings.map((f) => [f.code, f.docId, f.n])).toEqual([
        ["DUPLICATE_NUMBER", "a", 2], ["DUPLICATE_NUMBER", "b", 2]]);
      expect(codes([mk("SI-0007", "a")])).toEqual([]);
    });

  it("flags a number out of order with its date", () => {
    const a = base({ id: "a", number: "SI-0001", issueDate: "2026-10-10" });
    const b = base({ id: "b", number: "SI-0002", issueDate: "2026-10-05" });
    expect(runChecks([a, b], TODAY).findings.map((f) => f.code))
      .toEqual(["NUMBER_ORDER"]);
  });

  it("does not ask a supplier's own numbers to run in order", () => {
    const s = (n: string, id: string): Doc => base({ id, kind: "supplier",
      number: n, seller: { name: "Sup", trn: "100234567800003" } });
    expect(codes([s("GP-1", "a"), s("GP-9", "b")])).toEqual([]);
    expect(codes([s("GP-1", "a"), s("GP-1", "b")]))
      .toEqual(["DUPLICATE_NUMBER", "DUPLICATE_NUMBER"]);
  });

  it("splits a number into series and serial", () => {
    expect(serialOf("SI-2026-0007")).toEqual({ series: "SI-2026-",
      serial: 7, width: 4 });
    expect(serialOf("ABC")).toBeNull();
  });
});

describe("the demo's invoice data", () => {
  const docs = docsOf(PAYABLES_INITIAL, companyOf("Demo Company LLC"));
  const c = runChecks(docs, TODAY);

  it("reads the sales samples and the supplier bills not declined", () => {
    expect(docs.filter((d) => d.kind === "sales")).toHaveLength(
      SEED_SALES.length);
    expect(docs.filter((d) => d.kind === "supplier")).toHaveLength(5);
    expect(docs.every((d) => d.href.startsWith("#/"))).toBe(true);
  });

  it("finds the faults left in on purpose, each on its own invoice", () => {
    const at = (code: string): string[] => c.findings
      .filter((f) => f.code === code).map((f) => f.docId);
    expect(at("NUMBER_GAP")).toEqual(["si-SI-2026-0007"]);
    expect(at("VAT_MISMATCH")).toEqual(["si-SI-2026-0008"]);
    expect(at("BUYER_TRN_SHAPE")).toEqual(["si-SI-2026-0009"]);
    expect(at("BUYER_TRN_MISSING")).toEqual(["si-SI-2026-0010"]);
    expect(at("FUTURE_ISSUE_DATE")).toEqual(["si-SI-2026-0011"]);
    expect(at("DUPLICATE_NUMBER").sort()).toEqual(["si-SI-2026-0005",
      "si-SI-2026-0005-b"]);
    expect(at("TAX_NOT_DECIDED")).toEqual(["bill-s6"]);
  });

  it("counts passed and failing per check, and they add up", () => {
    for (const r of c.rows) {
      expect(r.passed + r.failing).toBe(docs.length);
    }
    expect(c.rows.find((r) => r.check === "vat")?.failing).toBe(1);
    expect(c.clean).toBeLessThan(docs.length);
  });

  it("is the same on every run", () => {
    expect(runChecks(docs, TODAY)).toEqual(c);
    expect(runChecks([...docs].reverse(), TODAY).findings.length)
      .toBe(c.findings.length);
  });
});
