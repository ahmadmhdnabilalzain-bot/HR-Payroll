import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { suggestMatches, type MatchDoc } from "../src/einvoicing/match";

const TRN = "100000000000029";
const inv = { supplierTrn: TRN, supplierName: "Supplier LLC",
  number: "SUP-1", net: fils(10000n), vat: fils(500n),
  issueDate: "2026-11-10" };
const id = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const doc = (n: number, over: Partial<MatchDoc> = {}): MatchDoc => ({
  id: id(n), counterpartyTrn: TRN, counterpartyName: "Supplier LLC",
  documentNumber: "SUP-1", net: fils(10000n), vat: fils(500n),
  taxDate: "2026-11-10", status: "active", direction: "purchase",
  ...over });

describe("suggestMatches (pure)", () => {
  it("exact_by_trn_and_number", () => {
    expect(suggestMatches(inv, [doc(1)])).toEqual([expect.objectContaining({
      vatDocumentId: id(1), rank: "exact", differences: [] })]);
  });

  it("likely_within_tolerance", () => {
    const near = doc(2, { documentNumber: "OTHER", net: fils(10100n),
      taxDate: "2026-11-17" });
    expect(suggestMatches(inv, [near])).toEqual([expect.objectContaining({
      rank: "likely", differences: ["NET_DIFFERS", "DATE_DIFFERS"] })]);
    const vatOnly = doc(3, { documentNumber: "OTHER", vat: fils(400n) });
    expect(suggestMatches(inv, [vatOnly])[0]?.differences).toEqual(
      ["VAT_DIFFERS"]);
    expect(suggestMatches(inv, [doc(4, { documentNumber: "OTHER",
      net: fils(10101n) })])).toEqual([]);
    expect(suggestMatches(inv, [doc(5, { documentNumber: "OTHER",
      taxDate: "2026-11-18" })])).toEqual([]);
  });

  it("name_fallback_without_trn", () => {
    const noTrn = { ...inv, supplierTrn: null };
    const r = suggestMatches(noTrn, [doc(6, { counterpartyTrn: null,
      counterpartyName: "SUPPLIER llc" })]);
    expect(r[0]?.rank).toBe("exact");
    const other = suggestMatches(inv, [doc(7, {
      counterpartyTrn: "100000000000037", counterpartyName: "Other" })]);
    expect(other).toEqual([]);
    const named = suggestMatches(inv, [doc(8, {
      counterpartyTrn: "100000000000037" })]);
    expect(named[0]?.differences).toContain("TRN_DIFFERS");
  });

  it("voided_and_sales_ignored", () => {
    expect(suggestMatches(inv, [doc(9, { status: "voided" }),
      doc(10, { direction: "sale" })])).toEqual([]);
  });

  it("suggestions_sorted_and_capped", () => {
    const docs = Array.from({ length: 15 }, (_, i) => doc(20 + i, {
      documentNumber: `N-${i}`,
      taxDate: `2026-11-${String(3 + (i % 8)).padStart(2, "0")}` }));
    docs.push(doc(99));
    const r = suggestMatches(inv, docs);
    expect(r).toHaveLength(10);
    expect(r[0]?.rank).toBe("exact");
    const dist = r.slice(1).map((x) => Math.abs(Date.parse(x.taxDate) -
      Date.parse(inv.issueDate)));
    expect(dist).toEqual([...dist].sort((a, b) => a - b));
  });
});
