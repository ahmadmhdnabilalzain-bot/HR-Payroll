import type { App } from "../../src/http/context";
import type { Seeded } from "./seed";
import type { FakeEInvoiceProvider } from
  "../../src/einvoicing/fake-provider";
import { canonical, draft } from "./einv";
import { asUser, seedVat } from "./seed-vat";
import type { Clock } from "./test-app";

/**
 * Plan 12 rows of the leak suite: `{id}` kinds of every VAT GET
 * route (all are owner and hr only, so manager and employee get 403
 * before any lookup) and the query strings they need.
 */
export type VatKind = "vatDocument" | "vatPurchase" | "vatReturn" |
  "ctWorksheet" | "einvoice" | "einvoiceIn";

export const VAT_ID_KIND: Record<string, VatKind | null> = {
  getVatParameters: null, getTaxProfile: null, listTaxCategories: null,
  listVatDocuments: null, getVatDocument: "vatDocument",
  listEmployeeExpenseCases: null,
  getEmployeeExpenseAssessment: "vatPurchase",
  listVatPeriods: null, getVatReturn: "vatReturn",
  getVatReturnChecklist: "vatReturn", exportVatReturn: "vatReturn",
  exportVatReturnDocuments: "vatReturn",
  listCtWorksheets: null, getCtWorksheet: "ctWorksheet",
  getEinvoicingReadiness: null, listEinvoices: null,
  getEinvoice: "einvoice", getEinvoiceMatchSuggestions: "einvoiceIn",
};

export const VAT_QUERY: Record<string, string> = {
  listVatPeriods: "?from=2025-01-01&to=2025-12-31",
};

async function must(p: Promise<{ status: number; text: string;
  body: any }>) {
  const r = await p;
  if (r.status >= 300) throw new Error(`${r.status} ${r.text}`);
  return r.body;
}

/** One row of each VAT kind in the leak company; their ids. */
export async function seedLeakVat(ctx: { app: App; clock: Clock;
  deps: { einvoiceProvider: unknown } },
  s: Seeded): Promise<Record<VatKind, string>> {
  const v = await seedVat(ctx, s, { firstPeriodStart: "2025-01-01" });
  const hr = asUser(ctx, s, s.hr);
  const doc = await must(hr("POST", "/v1/vat/documents", {
    direction: "sale", kind: "tax-invoice", documentNumber: "L-1",
    issueDate: "2026-01-10", counterpartyName: "Buyer LLC",
    counterpartyTrn: null, categoryId: v.categories.stdSales,
    emirate: "DU", net: "100.00", vat: "5.00", claimedVat: null }));
  const buy = await must(hr("POST", "/v1/vat/documents", {
    direction: "purchase", kind: "tax-invoice", documentNumber: "L-2",
    issueDate: "2026-01-12", counterpartyName: "Supplier LLC",
    counterpartyTrn: null, categoryId: v.categories.stdPurchases,
    emirate: null, net: "100.00", vat: "5.00", claimedVat: null }));
  await must(hr("PUT", `/v1/vat/documents/${buy.id}/employee-expense`,
    { case: "transport", attestations: {} }));
  const ret = await must(hr("POST", "/v1/vat/returns",
    { periodStart: "2025-10-01" }));
  const ct = await must(hr("POST", "/v1/corporate-tax/worksheets",
    { periodStart: "2026-01-01", periodEnd: "2026-12-31" }));
  const inv = await must(hr("POST", "/v1/einvoices", draft(
    v.categories.stdSales, { transactionDate: "2026-02-10",
      issueDate: "2026-02-10" })));
  const fake = ctx.deps.einvoiceProvider as FakeEInvoiceProvider;
  fake.deliver({ scheme: "0235", id: "1000000000" }, { messageId: "leak-1",
    receivedAt: "x", payload: canonical("100000000000003") });
  await must(hr("POST", "/v1/einvoices/sync"));
  const inbound = await must(hr("GET", "/v1/einvoices?direction=inbound"));
  return { vatDocument: doc.id, vatPurchase: buy.id, vatReturn: ret.id,
    ctWorksheet: ct.id, einvoice: inv.id, einvoiceIn: inbound.items[0].id };
}
