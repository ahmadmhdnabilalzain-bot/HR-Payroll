import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  computeDocumentVat,
  ledgerMulDiv,
  ledgerNeg,
  ledgerSum,
  resolveTaxCode,
  vatRatesOn,
  type VatLineInput,
} from "../src/index";
import { F, linesArb, RATES, RATES_OFFICIAL } from "./vat-helpers";

const codes = (r: { unverified: readonly { code: string }[] }) =>
  r.unverified.map((u) => u.code);

describe("rates come from the pack, not from the engine", () => {
  it("reads the ae-vat pack and flags the secondary rate", () => {
    const r = vatRatesOn("2026-11-29");
    expect(r.standardBps).toBe(500n);
    expect(r.rounding).toBe("HALF_UP");
    expect(new Set(codes(r))).toEqual(new Set([
      "ROUNDING_TIE_CONVENTION", "ROUNDING_LEVEL_NOT_STATED",
      "RATE_SOURCE_SECONDARY"]));
  });
  it("a primary-sourced rate drops the source flag", () => {
    expect(codes(RATES_OFFICIAL)).toEqual(["ROUNDING_LEVEL_NOT_STATED"]);
  });
});

describe("resolveTaxCode (DL 45, 46, 48; ER 48)", () => {
  const facts = { chosen: null, direction: "sale" as const,
    designatedZone: false };
  it("each decided code is its own treatment, with its rate", () => {
    const std = resolveTaxCode({ ...facts, code: "standard" }, RATES);
    expect(std).toMatchObject({ status: "decided", rateBps: 500n,
      selfAssessed: false });
    for (const code of ["zero", "exempt", "out-of-scope"] as const) {
      expect(resolveTaxCode({ ...facts, code }, RATES)).toMatchObject({
        treatment: code, rateBps: 0n, unverified: [] });
    }
  });
  it("reverse charge: domestic rate, self-assessed, purchases only", () => {
    const rc = resolveTaxCode({ ...facts, code: "reverse-charge",
      direction: "purchase" }, RATES);
    expect(rc).toMatchObject({ rateBps: 500n, selfAssessed: true });
    expect(codes(rc)).toContain("REVERSE_CHARGE_SCOPE_PARTIAL");
    expect(() => resolveTaxCode({ ...facts, code: "reverse-charge" },
      RATES)).toThrow(expect.objectContaining(
      { code: "TREATMENT_DIRECTION_INVALID" }));
  });
  it("an import has no computed rate", () => {
    const r = resolveTaxCode({ ...facts, code: "import",
      direction: "purchase" }, RATES);
    expect(r).toMatchObject({ treatment: "import", rateBps: null });
  });
  it("undetermined: nothing posts; the fallback is conservative", () => {
    const sale = resolveTaxCode({ ...facts, code: "undetermined" }, RATES);
    expect(sale).toEqual({ status: "undecided", fallback: "standard",
      unverified: [] });
    const buy = resolveTaxCode({ ...facts, code: "undetermined",
      direction: "purchase" }, RATES);
    expect(buy).toMatchObject({ status: "undecided",
      fallback: "no-input-deduction" });
  });
  it("a person's choice decides; zero is never inferred", () => {
    const r = resolveTaxCode({ ...facts, code: "undetermined",
      chosen: "zero" }, RATES);
    expect(r).toMatchObject({ status: "decided", treatment: "zero" });
    expect(() => resolveTaxCode({ ...facts, code: "standard",
      chosen: "zero" }, RATES)).toThrow(expect.objectContaining(
      { code: "TREATMENT_CONFLICT" }));
  });
  it("the designated-zone flag changes nothing but adds an item", () => {
    const plain = resolveTaxCode({ ...facts, code: "standard" }, RATES);
    const zone = resolveTaxCode({ ...facts, code: "standard",
      designatedZone: true }, RATES);
    expect(zone).toMatchObject({ treatment: "standard", rateBps: 500n });
    expect(codes(zone)).toContain("DESIGNATED_ZONE_LIST_NOT_READ");
    expect(codes(plain)).not.toContain("DESIGNATED_ZONE_LIST_NOT_READ");
  });
});

describe("document VAT (note 1.2 ER 61, R06)", () => {
  const line = (id: string, net: number, t: VatLineInput["treatment"] =
    "standard"): VatLineInput => ({ id, net: F(net), treatment: t });

  it("golden: AED 100.00 at the standard rate is AED 5.00", () => {
    const d = computeDocumentVat([line("a", 10000)], RATES);
    expect(d.vatCharged).toBe(500n);
    expect(d.gross).toBe(10500n);
    expect(d.status).toBe("proposed");
  });
  it("golden R06: three lines of 10 fils round once, not per line", () => {
    const d = computeDocumentVat([line("a", 10), line("b", 10),
      line("c", 10)], RATES);
    // 30 fils x 5% = 1.5 fils, half-up to 2; per-line would give 3.
    expect(d.vatCharged).toBe(2n);
    expect(d.lines.map((l) => l.vat)).toEqual([1n, 1n, 0n]);
    expect(codes(d)).toContain("ROUNDING_LEVEL_NOT_STATED");
  });
  it("golden: an exact half rounds up (convention, flagged)", () => {
    expect(computeDocumentVat([line("a", 10)], RATES).vatCharged).toBe(1n);
    expect(computeDocumentVat([line("a", 30)], RATES).vatCharged).toBe(2n);
    expect(codes(computeDocumentVat([line("a", 10)], RATES)))
      .toContain("ROUNDING_TIE_CONVENTION");
  });
  it("zero, exempt and out-of-scope lines carry no tax", () => {
    const d = computeDocumentVat([line("a", 10000), line("b", 5000, "zero"),
      line("c", 7000, "exempt"), line("d", 100, "out-of-scope")], RATES);
    expect(d.vatCharged).toBe(500n);
    expect(d.lines.map((l) => l.vat)).toEqual([500n, 0n, 0n, 0n]);
    expect(d.gross).toBe(d.netTotal + 500n);
  });
  it("reverse charge is self-assessed and not on the gross", () => {
    const d = computeDocumentVat([line("a", 20000, "reverse-charge")],
      RATES);
    expect(d.vatSelfAssessed).toBe(1000n);
    expect(d.vatCharged).toBe(0n);
    expect(d.gross).toBe(20000n);
  });
  it("an import takes the customs amount; the engine adds none", () => {
    const d = computeDocumentVat([{ id: "i", net: F(10000),
      treatment: "import", enteredVat: F(480) }], RATES);
    expect(d.vatImport).toBe(480n);
    expect(d.vatCharged).toBe(0n);
    expect(() => computeDocumentVat([line("i", 1, "import")], RATES))
      .toThrow(expect.objectContaining({ code: "IMPORT_VAT_NOT_ENTERED" }));
    expect(() => computeDocumentVat([{ ...line("a", 1),
      enteredVat: F(1) }], RATES)).toThrow(expect.objectContaining(
      { code: "ENTERED_VAT_NOT_ALLOWED" }));
  });
  it("refuses mixed signs in a group and duplicate ids", () => {
    expect(() => computeDocumentVat([line("a", 100), line("b", -50)],
      RATES)).toThrow(expect.objectContaining({ code: "MIXED_SIGNS" }));
    expect(() => computeDocumentVat([line("a", 1), line("a", 2)], RATES))
      .toThrow(expect.objectContaining({ code: "DUPLICATE_LINE_ID" }));
  });
});

describe("document VAT properties", () => {
  it("lines add to groups, groups to the document, to the rounding", () => {
    fc.assert(fc.property(linesArb, (lines) => {
      const d = computeDocumentVat(lines, RATES);
      expect(ledgerSum(d.lines.map((l) => l.vat)))
        .toBe(ledgerSum(d.groups.map((g) => g.vat)));
      for (const g of d.groups) {
        const members = d.lines.filter((l) => l.treatment === g.treatment);
        expect(ledgerSum(members.map((l) => l.vat))).toBe(g.vat);
        const rate = g.treatment === "standard" ||
          g.treatment === "reverse-charge" ? 500n : 0n;
        expect(g.vat).toBe(ledgerMulDiv(g.net, rate, 10000n, "HALF_UP"));
      }
    }));
  });
  it("balances: gross = net + tax shown; nothing else is added", () => {
    fc.assert(fc.property(linesArb, (lines) => {
      const d = computeDocumentVat(lines, RATES);
      const std = d.lines.filter((l) => l.treatment === "standard");
      expect(d.gross).toBe(d.netTotal + ledgerSum(std.map((l) => l.vat)));
      expect(d.vatCharged + d.vatSelfAssessed + d.vatImport)
        .toBe(ledgerSum(d.lines.map((l) => l.vat)));
    }));
  });
  it("the tax is within half a fil of the exact figure", () => {
    fc.assert(fc.property(linesArb, (lines) => {
      const d = computeDocumentVat(lines, RATES);
      for (const g of d.groups) {
        const rate = g.treatment === "standard" ||
          g.treatment === "reverse-charge" ? 500n : 0n;
        const twice = (g.vat * 10000n - g.net * rate) * 2n;
        expect(twice <= 10000n && twice >= -10000n).toBe(true);
      }
    }));
  });
  it("a negative document is the exact negation of its twin", () => {
    fc.assert(fc.property(linesArb, (lines) => {
      const pos = computeDocumentVat(lines, RATES);
      const neg = computeDocumentVat(lines.map((l) => ({ ...l,
        net: ledgerNeg(l.net) })), RATES);
      pos.lines.forEach((l, i) => {
        expect(neg.lines[i]!.vat).toBe(ledgerNeg(l.vat));
      });
    }));
  });
});
