import { afterEach, describe, expect, it } from "vitest";
import type { CrmAction } from "../../src/crm/actions";
import { reduce, INITIAL, type DemoState } from "../../src/demo/state";
import { booksPostings } from "../../src/ledger/books";
import { resolveTemplate } from "../../src/crm/templates";
import { quoteTotal } from "../../src/crm/world";
import { salesPort } from "../../src/crm/ports";
import { adapter } from "../../src/wiring/crm-sales.adapter";
import { crmAccountOf, customerOfCrm } from "../../src/wiring/crm-sales-link";
import { totalsOf } from "../../src/sales/vat";

const ON = "2026-10-27";
const base = { by: "emp-028", on: ON };
const go = (s: DemoState, a: CrmAction): DemoState => reduce(s, a);

const start = (): DemoState => ({ ...INITIAL, role: "hr", signedIn: true,
  seatGrants: [], readOnly: false });

function accepted(unit = 100_000, company = false): DemoState {
  let s = start();
  if (company) {
    s = go(s, { type: "crm-company-save", ...base, company: { id: "",
      name: "Harbour Trading LLC", nameAr: "", trn: "100200300400500",
      city: "Dubai", owner: base.by } } as CrmAction);
  }
  const companyId = company ? s.crm.companies[0]!.id : null;
  s = go(s, { type: "crm-opp-save", ...base, opp: { id: "",
    name: "Cafe cards", companyId, contactId: null, offerType: "card",
    value: 500_000, closeBy: "2026-12-01", values: {}, note: "",
    termMonths: null } });
  s = go(s, { type: "crm-quote-save", ...base, quote: { id: "",
    oppId: "opp-0001", validUntil: "", note: "", lines: [
      { offerType: "card", description: "Card set-up", qtyMilli: 1000,
        unit, discountBp: 0 },
      { offerType: "card", description: "Cards", qtyMilli: 2500,
        unit: 3333, discountBp: 1000 }] } });
  s = go(s, { type: "crm-quote-submit", id: "quote-0001", ...base });
  s = go(s, { type: "crm-quote-send", id: "quote-0001", ...base });
  return go(s, { type: "crm-quote-answer", id: "quote-0001",
    verdict: "accepted", ...base });
}
const convert = (s: DemoState) =>
  go(s, { type: "crm-quote-convert", id: "quote-0001", ...base });
const nPost = (s: DemoState) => booksPostings(s, "S").length;

afterEach(() => adapter.install());

describe("crm <-> sales adapter", () => {
  it("sales ON: one customer and one DRAFT, ids written back", () => {
    adapter.install();
    expect(salesPort()).not.toBeNull();
    const s0 = accepted();
    const c0 = s0.sales.customers.length, i0 = s0.sales.invoices.length;
    const p0 = nPost(s0);
    const s = convert(s0);
    const q = s.crm.quotes[0]!;
    expect(q.state).toBe("converted");
    expect(s.sales.customers).toHaveLength(c0 + 1);
    expect(s.sales.invoices).toHaveLength(i0 + 1);
    const inv = s.sales.invoices.at(-1)!;
    expect(inv.state).toBe("draft");
    expect(inv.number).toBe("");
    expect(q.invoiceDraftId).toBe(inv.id);
    expect(q.customerId).toBe(s.sales.customers.at(-1)!.id);
    expect(inv.customerId).toBe(q.customerId);
    expect(s.crm.customers).toHaveLength(0);
    expect(s.crm.invoiceDrafts).toHaveLength(0);
    expect(nPost(s)).toBe(p0);
  });

  it("totals equal what CRM computed, VAT included", () => {
    adapter.install();
    const s = convert(accepted());
    const inv = s.sales.invoices.at(-1)!;
    const t = totalsOf(inv.lines, inv.date);
    // 100000 + round(2.5*3333=8332.5 -> 8333, less 10% = 833) = 107500
    expect(t.net).toBe(100_000 + 8333 - 833);
    expect(t.total).toBe(t.net + t.vat);
    expect(t.vat).toBe(Math.round(t.net * 0.05));
    const crm = quoteTotal(s.crm.quotes[0]!, resolveTemplate(s.crm));
    expect(t.total).toBe(crm.total);
    expect(t.vat).toBe(crm.vat);
  });

  it("converting twice does not double", () => {
    adapter.install();
    const once = convert(accepted());
    const twice = convert(once);
    expect(twice.sales.customers).toHaveLength(once.sales.customers.length);
    expect(twice.sales.invoices).toHaveLength(once.sales.invoices.length);
    expect(twice.crm.quotes).toEqual(once.crm.quotes);
  });

  it("reuses the customer already known for the account", () => {
    adapter.install();
    const s0 = accepted(100_000, true);
    const c0 = s0.sales.customers.length;
    const once = convert(s0);
    expect(once.sales.customers).toHaveLength(c0 + 1);
    const cid = once.crm.quotes[0]!.customerId!;
    expect(once.crm.companies[0]!.customerId).toBe(cid);
    expect(cid.startsWith("crm-")).toBe(false);
    // A second won quote for the same account reuses that customer.
    let s = once;
    s = go(s, { type: "crm-quote-save", ...base, quote: { id: "",
      oppId: "opp-0001", validUntil: "", note: "", lines: [{
        offerType: "card", description: "More", qtyMilli: 1000,
        unit: 5000, discountBp: 0 }] } });
    s = go(s, { type: "crm-quote-submit", id: "quote-0002", ...base });
    s = go(s, { type: "crm-quote-send", id: "quote-0002", ...base });
    s = go(s, { type: "crm-quote-answer", id: "quote-0002",
      verdict: "accepted", ...base });
    s = go(s, { type: "crm-quote-convert", id: "quote-0002", ...base });
    expect(s.sales.customers).toHaveLength(c0 + 1);
    expect(s.crm.quotes[1]!.customerId).toBe(cid);
    expect(s.sales.invoices.filter((i) => i.customerId === cid))
      .toHaveLength(2);
  });

  it("sales OFF: CRM keeps its own customer and draft", () => {
    adapter.uninstall();
    expect(salesPort()).toBeNull();
    const s0 = accepted();
    const s = convert(s0);
    expect(s.sales).toBe(s0.sales);
    expect(s.crm.customers).toHaveLength(1);
    expect(s.crm.invoiceDrafts).toHaveLength(1);
    expect(s.crm.quotes[0]!.invoiceDraftId).toBe(s.crm.invoiceDrafts[0]!.id);
    expect(nPost(s)).toBe(nPost(s0));
  });

  it("links the sales customer back to the CRM account", () => {
    adapter.install();
    const s = convert(accepted(100_000, true));
    const co = s.crm.companies[0]!;
    const cust = customerOfCrm(s, co.id)!;
    expect(cust.name).toBe("Harbour Trading LLC");
    expect(crmAccountOf(s, cust.id)?.id).toBe(co.id);
    expect(crmAccountOf(s, "cust-none")).toBeNull();
    expect(customerOfCrm(s, "nope")).toBeNull();
  });

  it("a draft posts nothing: the books still balance", () => {
    adapter.install();
    const s = convert(accepted());
    for (const p of booksPostings(s, "S")) {
      const d = p.lines.reduce((a, l) => a + l.debit, 0n);
      const c = p.lines.reduce((a, l) => a + l.credit, 0n);
      expect(d).toBe(c);
    }
  });
});
