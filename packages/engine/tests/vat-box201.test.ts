import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  adjustDocument,
  computeDocumentVat,
  computeLedgerVat201,
  type LedgerVat201Input,
  type PostedVatLine,
} from "../src/index";
import { F, linesArb, RATES } from "./vat-helpers";

const none = { kind: "none" } as const;
const input = (lines: PostedVatLine[], over: Partial<LedgerVat201Input> =
  {}): LedgerVat201Input => ({ periodStart: "2026-10-01",
  periodEnd: "2026-12-31", lines, box2: none, box6: none, box7: none,
  adjustments: {}, refundRequested: false, ...over });

const sale = (id: string, net: number, vat: number,
  over: Partial<PostedVatLine> = {}): PostedVatLine => ({ id,
  direction: "sale", treatment: "standard", emirate: "AZ", net: F(net),
  vat: F(vat), decidedInputVat: null, intraTaxGroup: false, ...over });

const buy = (id: string, net: number, vat: number, decided: number | null,
  over: Partial<PostedVatLine> = {}): PostedVatLine => ({ id,
  direction: "purchase", treatment: "standard", emirate: null,
  net: F(net), vat: F(vat),
  decidedInputVat: decided === null ? null : F(decided),
  intraTaxGroup: false, ...over });

describe("VAT 201 from posted lines (note 1.8, R22, R23)", () => {
  it("golden: sales by emirate, zero and exempt, decided purchases", () => {
    const r = computeLedgerVat201(input([
      sale("s1", 100000, 5000), sale("s2", 40000, 2000, { emirate: "DU" }),
      sale("s3", 30000, 0, { treatment: "zero" }),
      sale("s4", 20000, 0, { treatment: "exempt" }),
      buy("p1", 60000, 3000, 3000), buy("p2", 10000, 500, 0),
    ]));
    expect(r.completeness).toBe("complete");
    expect(r.box1.AZ).toMatchObject({ amount: 100000n, vat: 5000n });
    expect(r.box1.DU).toMatchObject({ amount: 40000n, vat: 2000n });
    expect(r.boxes["4"].amount).toBe(30000n);
    expect(r.boxes["5"].amount).toBe(20000n);
    expect(r.boxes["9"]).toMatchObject({ amount: 70000n, vat: 3000n });
    expect(r.box12).toBe(7000n);
    expect(r.box13).toBe(3000n);
    expect(r.box14).toBe(4000n);
    expect(r.layout).toBe("guide-2021-v4.0");
    expect(r.unverified.map((u) => u.code))
      .toEqual(["VAT201_LAYOUT_2021_GUIDE"]);
  });
  it("golden R10: reverse charge shows in Box 3 and Box 10 alike", () => {
    const rc = buy("r", 200000, 10000, 10000, { treatment: "reverse-charge" });
    const r = computeLedgerVat201(input([rc]));
    expect(r.boxes["3"]).toMatchObject({ amount: 200000n, vat: 10000n });
    expect(r.boxes["10"]).toMatchObject({ amount: 200000n, vat: 10000n });
    expect(r.box14).toBe(0n);
  });
  it("a part-decided reverse charge: Box 10 is less than Box 3", () => {
    const rc = buy("r", 200000, 10000, 4000, { treatment: "reverse-charge" });
    const r = computeLedgerVat201(input([rc]));
    expect(r.boxes["3"].vat).toBe(10000n);
    expect(r.boxes["10"].vat).toBe(4000n);
    expect(r.box14).toBe(6000n);
  });
  it("undecided input tax leaves the totals empty, never a guess", () => {
    const r = computeLedgerVat201(input([sale("s", 100, 5),
      buy("p", 100, 5, null)]));
    expect(r.completeness).toBe("incomplete");
    expect(r.problems).toEqual([{ code: "INPUT_TAX_UNDECIDED",
      lineIds: ["p"], box: "9" }]);
    expect([r.box12, r.box13, r.box14, r.box15]).toEqual(
      [null, null, null, null]);
    expect(r.boxes["9"].vat).toBeNull();
  });
  it("a decided figure outside 0..tax is a problem", () => {
    const r = computeLedgerVat201(input([buy("p", 100, 5, 6)]));
    expect(r.problems.map((p) => p.code)).toEqual(["DECIDED_EXCEEDS_VAT"]);
  });
  it("a standard sale needs an emirate (ER 72(2))", () => {
    const r = computeLedgerVat201(input([sale("s", 1, 0, {
      emirate: null })]));
    expect(r.problems.map((p) => p.code)).toEqual(["EMIRATE_REQUIRED"]);
  });
  it("tax on a zero, exempt or out-of-scope line is a problem", () => {
    const r = computeLedgerVat201(input([sale("s", 100, 5,
      { treatment: "zero" })]));
    expect(r.problems.map((p) => p.code)).toEqual(["VAT_ON_NON_STANDARD"]);
  });
  it("sales cannot be reverse charge or import", () => {
    const r = computeLedgerVat201(input([sale("s", 1, 0,
      { treatment: "import" })]));
    expect(r.problems.map((p) => p.code))
      .toEqual(["TREATMENT_DIRECTION_INVALID"]);
  });
  it("golden R23: intra-group supplies are excluded and listed", () => {
    const r = computeLedgerVat201(input([sale("g", 9000, 450,
      { intraTaxGroup: true }), sale("s", 1000, 50)]));
    expect(r.box1.AZ.amount).toBe(1000n);
    expect(r.excluded).toEqual([{ id: "g", reason: "tax-group" }]);
  });
  it("imports and out-of-scope lines are excluded, Boxes 2, 6, 7 entered",
    () => {
      const imp = buy("i", 500, 25, null, { treatment: "import" });
      const oos = buy("o", 70, 0, null, { treatment: "out-of-scope" });
      const r = computeLedgerVat201(input([imp, oos], {
        box6: { kind: "entered", amount: F(500), vat: F(25) } }));
      expect(r.excluded.map((e) => e.reason)).toEqual([
        "import-entered-from-customs", "out-of-scope"]);
      expect(r.boxes["6"]).toMatchObject({ amount: 500n, vat: 25n });
      expect(r.box12).toBe(25n);
    });
  it("an unentered FTA box is a problem, not a zero", () => {
    const r = computeLedgerVat201(input([], { box2:
      { kind: "not-entered" } }));
    expect(r.problems).toEqual([{ code: "FTA_BOX_NOT_ENTERED",
      lineIds: ["-"], box: "2" }]);
  });
  it("nil return, refund flag and negative box warnings", () => {
    expect(computeLedgerVat201(input([])).warnings).toEqual(["NIL_RETURN"]);
    const refund = computeLedgerVat201(input([buy("p", 100, 5, 5)],
      { refundRequested: true }));
    expect(refund.box14).toBe(-5n);
    expect(refund.box15).toBe(true);
    expect(refund.warnings).toEqual(["NEGATIVE_BOX"]);
    const n = computeLedgerVat201(input([sale("s", 1, 0)],
      { refundRequested: true }));
    expect(n.warnings).toContain("REFUND_NOT_APPLICABLE");
  });
  it("adjustments enter the totals through their column", () => {
    const r = computeLedgerVat201(input([sale("s", 1000, 50)],
      { adjustments: { "1:AZ": F(-10), "9": F(2) } }));
    expect(r.box12).toBe(40n);
    expect(r.box13).toBe(2n);
    expect(r.box14).toBe(38n);
  });
  it("refuses a period that is not ordered ISO dates", () => {
    expect(() => computeLedgerVat201(input([], { periodStart:
      "2026-12-31", periodEnd: "2026-10-01" }))).toThrow(
      expect.objectContaining({ code: "INVALID_PERIOD" }));
  });
});

describe("VAT 201 properties", () => {
  const posted = (lines: ReturnType<typeof computeDocumentVat>["lines"],
    direction: "sale" | "purchase"): PostedVatLine[] => lines.map((l) => ({
    id: l.id, direction, treatment: direction === "sale" &&
      l.treatment === "reverse-charge" ? "standard" : l.treatment,
    emirate: "AZ", net: l.net, vat: l.vat, decidedInputVat: l.vat,
    intraTaxGroup: false }));

  it("Box 14 is Box 12 less Box 13, and credit notes net to zero", () => {
    fc.assert(fc.property(linesArb, (lines) => {
      const inv = computeDocumentVat(lines, RATES);
      const zero = Object.fromEntries(lines.map((l) => [l.id, F(0)]));
      const note = adjustDocument(inv, zero, RATES);
      const noteLines = note.lines.map((l) => ({ ...l,
        id: `n-${l.id}` }));
      const both = [...posted(inv.lines, "sale"),
        ...posted(noteLines, "sale")];
      const alone = computeLedgerVat201(input(posted(inv.lines, "sale")));
      expect(alone.box14).toBe(alone.box12! - alone.box13!);
      const net = computeLedgerVat201(input(both));
      expect(net.completeness).toBe("complete");
      expect(net.box12).toBe(0n);
      expect(net.box14).toBe(0n);
      expect(net.box1.AZ.amount).toBe(0n);
    }));
  });
});
