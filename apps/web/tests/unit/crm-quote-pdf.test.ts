import { quoteTotals } from "@payroll/engine/crm";
import type { CrmQuote, CrmTemplate } from "@payroll/contract";
import { CRM_TEMPLATES } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { qtyText, quotePdf } from "../../src/crm/quotePdf";
import { AR, EN } from "../../src/crm/words";
import type { World } from "../../src/crm/model";
import { LETTERHEAD } from "../../src/pdf";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { pdfText } from "../helpers/pdf-text";

const tpl: CrmTemplate = CRM_TEMPLATES.find((t) => t.id === "trading")!;
const offer = tpl.offerTypes[0]!.id;
const lines = [
  { id: "l1", offerType: offer, description: "Steel bars", qtyMilli: 2500,
    unit: 123_456, discountBp: 1000 },
  { id: "l2", offerType: offer, description: "Delivery", qtyMilli: 1000,
    unit: 50_000, discountBp: 0 },
];
const q: CrmQuote = {
  id: "q1", ref: "Q-0042", oppId: "o1", companyId: "c1", contactId: null,
  current: { n: 2, lines, validUntil: "2026-12-30", by: "p1",
    on: "2026-11-30", note: "Delivery within two weeks." },
  history: [], state: "signed-off", by: "p1", on: "2026-11-30",
  submittedBy: "p1", needs: null, decidedBy: "p2",
  decidedOn: "2026-11-30", decideReason: "", sentOn: null,
  answeredOn: null, nudges: [], customerId: null, invoiceDraftId: null,
};
const w = { companies: [{ id: "c1", name: "Zarqan Trading LLC",
  nameAr: "شركة زرقان للتجارة", trn: "", city: "", owner: "p1",
  on: "2026-11-01" }], contacts: [], opps: [], leads: [], activities: [],
quotes: [q], renewals: [], attachments: [], events: [] } as unknown as World;
const who = (id: string | null): string => id === "p2" ? "Sara" : "Omar";
const t = quoteTotals(lines, tpl.quote.vatPercent);

describe("quotation PDF", () => {
  it("holds the lines and the totals the engine works out", () => {
    const doc = quotePdf(q, w, tpl, "en", who);
    const table = doc.sections[0]!.table!;
    expect(table.rows).toHaveLength(2);
    expect(table.rows[0]![5]).toEqual({ fils: BigInt(t.lines[0]!.net) });
    expect(table.rows[0]![2]).toBe(qtyText(2500));
    const kv = new Map(doc.sections[1]!.kvs!.map(([k, v]) => [k, v]));
    expect(kv.get("Subtotal")).toEqual({ fils: BigInt(t.subtotal) });
    expect(kv.get("Discount")).toEqual({ fils: BigInt(t.discount) });
    expect(kv.get(`VAT at ${tpl.quote.vatPercent}%`))
      .toEqual({ fils: BigInt(t.vat) });
    expect(kv.get("Total")).toEqual({ fils: BigInt(t.total) });
    expect(doc.signers!.map((s) => s.role)).toEqual(
      [EN["quo.pdf.prepared"], EN["quo.pdf.signed"]]);
    expect(doc.subtitle).toBeUndefined();
  });

  it("builds in Arabic with Arabic words and no raw keys", () => {
    const doc = quotePdf(q, w, tpl, "ar", who);
    expect(doc.lang).toBe("ar");
    const all = JSON.stringify(doc, (_k, v) =>
      typeof v === "bigint" ? String(v) : v);
    expect(all).not.toMatch(/quo\.[a-z]/);
    expect(all).toContain(AR["quo.pdf.terms"]);
    expect(all).toContain("شركة زرقان للتجارة");
  });

  it("says a draft is not signed off, and prints the letterhead", () => {
    const d = quotePdf({ ...q, state: "draft", decidedBy: null,
      decidedOn: null }, w, tpl, "en", who);
    expect(d.subtitle).toBe(EN["quo.pdf.draft"]);
    expect(d.signers).toHaveLength(1);
    const text = pdfText(buildPdfBytes(quotePdf(q, w, tpl, "en", who)))
      .join(" ");
    expect(text).toContain(LETTERHEAD.name);
    expect(text).toContain("Q-0042");
    expect(text).not.toMatch(/compliant|certified|price list/i);
  });
});
