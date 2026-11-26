import { EInvoiceDraft, KNOWN_EINVOICE_FIELDS } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { checkEinvoiceDraft, parseInbound } from "../src/einvoicing/check";
import { overdueCounts } from "../src/einvoicing/overdue";
import { canonical, draft, LINE } from "./helpers/einv";

const CAT = "00000000-0000-4000-8000-0000000012c1";
const OWN_TIN = "1000000000";
const parsed = (over: Record<string, unknown> = {}) =>
  EInvoiceDraft.parse(draft(CAT, over));

describe("e-invoice checks (pure)", () => {
  it("line_net_checked", () => {
    const d = parsed({ lines: [{ ...LINE, quantity: "2",
      unitPrice: "10.00", net: "20.01", vat: "1.00" }] });
    expect(checkEinvoiceDraft(d, "standard")).toContain(
      "LINE_NET_MISMATCH:0");
    const ok = parsed({ lines: [{ ...LINE, quantity: "0.333",
      unitPrice: "10.00", net: "3.33", vat: "0.17" }] });
    expect(checkEinvoiceDraft(ok, "standard")).toEqual([]);
  });

  it("line_vat_checked", () => {
    const d = parsed({ lines: [{ ...LINE, treatment: "zero-rated",
      vat: "1.00" }] });
    expect(checkEinvoiceDraft(d, "zero-rated")).toContain("LINE_VAT:0");
  });

  it("treatment_and_buyer_trn", () => {
    const mixed = parsed({ lines: [LINE, { ...LINE,
      treatment: "zero-rated", vat: "0.00" }] });
    expect(checkEinvoiceDraft(mixed, "standard")).toEqual(
      ["LINE_TREATMENT_MISMATCH:1"]);
    const noTrn = parsed({ buyer: { ...draft(CAT).buyer, trn: null } });
    expect(checkEinvoiceDraft(noTrn, "standard")).toEqual(
      ["BUYER_TRN_REQUIRED"]);
    const abroad = parsed({ buyer: { ...draft(CAT).buyer, trn: null,
      address: { line1: "1", city: "Riyadh", emirate: null,
        country: "SA" } } });
    expect(checkEinvoiceDraft(abroad, "standard")).toEqual([]);
  });

  it("credit_note_fields", () => {
    const r = EInvoiceDraft.safeParse(draft(CAT, { type: "credit-note",
      creditReason: "returned goods" }));
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["precedingInvoiceNumber"]);
  });

  it("inbound_parse_rejects_extra_and_large", () => {
    const big = canonical("100000000000003", { lines: [{ ...LINE,
      description: "x".repeat(2_000_000) }] });
    expect(parseInbound(big, 1_048_576, OWN_TIN)).toEqual({ ok: false,
      codes: ["INBOUND_TOO_LARGE"] });
    const { lines: _l, ...noLines } = canonical("100000000000003");
    const r = parseInbound(noLines, 1_048_576, OWN_TIN);
    expect(r.ok).toBe(false);
    if (r.ok === false) expect(r.codes[0]).toMatch(/^invalid_type:lines$/);
    const extra = parseInbound({ ...canonical("100000000000003"),
      script: "<b>x</b>" }, 1_048_576, OWN_TIN);
    expect(extra).toEqual({ ok: false, codes: ["unrecognized_keys:"] });
    const good = parseInbound(canonical("100000000000003"), 1_048_576,
      OWN_TIN);
    expect(good.ok).toBe(true);
  });

  it("inbound_totals_and_foreign_buyer", () => {
    const wrong = canonical("100000000000003", { totals: { net: "100.00",
      vat: "5.00", gross: "106.00" } });
    expect(parseInbound(wrong, 1_048_576, OWN_TIN)).toEqual({ ok: false,
      codes: ["TOTALS_MISMATCH"] });
    expect(parseInbound(canonical("200000000000005"), 1_048_576, OWN_TIN))
      .toEqual({ ok: "foreign" });
    expect(parseInbound(undefined, 1_048_576, OWN_TIN).ok).toBe(false);
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(parseInbound(cyclic, 1_048_576, OWN_TIN)).toEqual({ ok: false,
      codes: ["INBOUND_NOT_JSON"] });
  });

  it("known_fields_only_two", () => {
    expect(KNOWN_EINVOICE_FIELDS.map((f) => f.id)).toEqual(
      ["IBT-030", "BTAE-15"]);
  });

  it("overdue_counts_by_issue_month", () => {
    const rows = [
      { type: "invoice", issueBy: "2027-07-20", status: "draft",
        acceptedOn: null },
      { type: "credit-note", issueBy: "2027-07-21", status: "failed",
        acceptedOn: null },
      { type: "invoice", issueBy: "2027-07-22", status: "accepted",
        acceptedOn: "2027-07-22" },
      // Accepted after its issue-by date: issued late (review M7).
      { type: "invoice", issueBy: "2027-07-23", status: "accepted",
        acceptedOn: "2027-07-25" },
      { type: "invoice", issueBy: "2027-08-02", status: "draft",
        acceptedOn: null },
      { type: "invoice", issueBy: null, status: "draft", acceptedOn: null },
    ] as const;
    expect(overdueCounts([...rows], "2027-08-01")).toEqual([
      { month: "2027-07", invoices: 2, creditNotes: 1 }]);
  });
});
