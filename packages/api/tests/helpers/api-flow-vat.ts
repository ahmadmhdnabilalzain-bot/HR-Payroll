import type { FakeEInvoiceProvider } from
  "../../src/einvoicing/fake-provider";
import type { EInvoiceProvider } from "../../src/einvoicing/provider";
import { canonical, draft } from "./einv";
import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> }) =>
  Promise<Res>;

/** The flow's clock is 2026-03; the VAT calendar starts in 2025. */
export const FLOW_PROFILE = {
  legalName: "Conf LLC", legalNameAr: null, trn: "100000000000003",
  vatRegisteredFrom: "2025-01-01", firstPeriodStart: "2025-01-01",
  periodMonths: 3, defaultEmirate: "DU", taxGroupMember: false,
  tradeLicenceNumber: null, einvoicingTin: null,
  lastAccountingPeriodEnd: "2025-12-31",
  lastAccountingPeriodRevenue: "2000000.00", holidays: [],
  expenseCategoryMap: [],
};

/** One happy-path call to every Plan 12 route (owner with MFA). */
export async function vatFlow(hit: Hitter, owner: string, c: string,
  provider: EInvoiceProvider): Promise<void> {
  await hit("getVatParameters", owner, c);
  await hit("getTaxProfile", owner, c);
  await hit("putTaxProfile", owner, c, {}, { ...FLOW_PROFILE,
    expectedVersion: 0 });
  const cat = await hit("createTaxCategory", owner, c, {}, {
    code: "std-sales", name: "Sales", nameAr: null, treatment: "standard",
    direction: "sale" });
  await hit("updateTaxCategory", owner, c, { id: cat.body.id },
    { nameAr: null });
  await hit("listTaxCategories", owner, c);
  await ledger(hit, owner, c, cat.body.id);
  await decision17(hit, owner, c);
  await returns(hit, owner, c);
  await corporateTax(hit, owner, c);
  await hit("getEinvoicingReadiness", owner, c);
  await hit("putEinvoicingReadiness", owner, c, {}, { providerName: "ASP",
    appointedOn: "2026-02-01", contractReference: null,
    testExchangeOn: null, liveOn: null, steps: { "provider-appointed":
      true }, expectedVersion: 0 });
  await einvoices(hit, owner, c);
  await matching(hit, owner, c, provider as FakeEInvoiceProvider);
}

/** The flow's app has the fake provider (test-app default). */
async function einvoices(hit: Hitter, owner: string, c: string)
  : Promise<void> {
  const cats = await hit("listTaxCategories", owner, c);
  const sale = cats.body.items.find((x: { code: string }) =>
    x.code === "std-sales");
  const inv = await hit("createOutboundEinvoice", owner, c, {},
    draft(sale.id, { transactionDate: "2026-02-10",
      issueDate: "2026-02-10" }));
  const id = { id: inv.body.id };
  await hit("sendEinvoice", owner, c, id, undefined,
    { headers: { "idempotency-key": "send-1" } });
  await hit("getEinvoice", owner, c, id);
  await hit("listEinvoices", owner, c, {}, undefined,
    { query: "?direction=outbound" });
  await hit("syncEinvoices", owner, c);
}

async function corporateTax(hit: Hitter, owner: string, c: string)
  : Promise<void> {
  const w = await hit("createCtWorksheet", owner, c, {},
    { periodStart: "2026-01-01", periodEnd: "2026-12-31" });
  const id = { id: w.body.id };
  await hit("updateCtWorksheet", owner, c, id, { expectedVersion: 0,
    inputs: { accountingProfit: "100000.00", adjustments: [],
      revenue: "2000000.00", sbr: { elected: false,
        revenueWithinThresholdInPriorPeriods: null,
        qualifyingFreeZoneOrMneMember: null },
      sbrLastPeriodEndOverride: null } });
  await hit("getCtWorksheet", owner, c, id);
  await hit("listCtWorksheets", owner, c);
  await hit("finaliseCtWorksheet", owner, c, id);
}

/** Q4 2025 (the flow clock is March 2026): compute, file, export. */
async function returns(hit: Hitter, owner: string, c: string)
  : Promise<void> {
  await hit("listVatPeriods", owner, c, {}, undefined,
    { query: "?from=2025-01-01&to=2025-12-31" });
  const r = await hit("computeVatReturn", owner, c, {},
    { periodStart: "2025-10-01" });
  const id = { id: r.body.id };
  const none = { kind: "none" };
  await hit("putVatReturnInputs", owner, c, id, { box2: none, box6: none,
    box7: none, adjustments: {}, refundRequested: false });
  await hit("getVatReturn", owner, c, id);
  await hit("getVatReturnChecklist", owner, c, id);
  await hit("exportVatReturn", owner, c, id);
  await hit("exportVatReturnDocuments", owner, c, id);
  const csv = { query: "?format=csv" };
  await hit("exportVatReturn", owner, c, id, undefined, csv);
  await hit("exportVatReturnDocuments", owner, c, id, undefined, csv);
  await hit("markVatReturnFiled", owner, c, id, { filedOn: "2026-01-20",
    ftaReference: "FTA-REF-1", checklistConfirmed: true });
}

async function ledger(hit: Hitter, owner: string, c: string,
  cat: string): Promise<void> {
  const doc = (n: string) => hit("createVatDocument", owner, c, {}, {
    direction: "sale", kind: "tax-invoice", documentNumber: n,
    issueDate: "2025-11-10", counterpartyName: "Buyer LLC",
    counterpartyTrn: "100000000000011", categoryId: cat, emirate: "DU",
    net: "1000.00", vat: "50.00", claimedVat: null });
  const a = await doc("F-1");
  const b = await doc("F-2");
  await hit("listVatDocuments", owner, c, {}, undefined,
    { query: "?direction=sale" });
  await hit("getVatDocument", owner, c, { id: a.body.id });
  await hit("updateVatDocument", owner, c, { id: a.body.id },
    { description: "checked" });
  await hit("voidVatDocument", owner, c, { id: b.body.id },
    { note: "entered twice" });
  await hit("importExpenseVat", owner, c, {}, { from: "2025-10-01",
    to: "2025-12-31" });
  await hit("checkTrn", owner, c, {}, { trn: "100000000000003" });
}

/** A purchase category and document with a Decision 17 assessment. */
async function decision17(hit: Hitter, owner: string, c: string)
  : Promise<string> {
  const cat = await hit("createTaxCategory", owner, c, {}, {
    code: "std-purchases", name: "Purchases", nameAr: null,
    treatment: "standard", direction: "purchase" });
  const doc = await hit("createVatDocument", owner, c, {}, {
    direction: "purchase", kind: "tax-invoice", documentNumber: "P-1",
    issueDate: "2025-11-12", counterpartyName: "Supplier LLC",
    counterpartyTrn: "100000000000029", categoryId: cat.body.id,
    emirate: null, net: "100.00", vat: "5.00", claimedVat: "5.00" });
  await hit("listEmployeeExpenseCases", owner, c);
  const path = { id: doc.body.id };
  await hit("putEmployeeExpenseAssessment", owner, c, path,
    { case: "transport", attestations: { "free-to-employee": true } });
  await hit("getEmployeeExpenseAssessment", owner, c, path);
  return doc.body.id;
}

/** A received invoice: suggestions, match, unmatch, then a purchase. */
async function matching(hit: Hitter, owner: string, c: string,
  fake: FakeEInvoiceProvider): Promise<void> {
  fake.deliver({ scheme: "0235", id: "1000000000" }, { messageId: "in-1",
    receivedAt: "2026-02-20T08:00:00.000Z",
    payload: canonical("100000000000003", { issueDate: "2026-02-10",
      transactionDate: "2026-02-10" }) });
  await hit("syncEinvoices", owner, c);
  const list = await hit("listEinvoices", owner, c, {}, undefined,
    { query: "?direction=inbound" });
  const id = { id: list.body.items[0].id };
  await hit("getEinvoiceMatchSuggestions", owner, c, id);
  const docs = await hit("listVatDocuments", owner, c, {}, undefined,
    { query: "?direction=purchase" });
  await hit("matchEinvoice", owner, c, id,
    { vatDocumentId: docs.body.items[0].id });
  await hit("unmatchEinvoice", owner, c, id);
  await hit("createPurchaseFromEinvoice", owner, c, id,
    { categoryId: docs.body.items[0].categoryId });
}
