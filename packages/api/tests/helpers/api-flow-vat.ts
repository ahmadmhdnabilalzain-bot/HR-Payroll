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
export async function vatFlow(hit: Hitter, owner: string, c: string)
  : Promise<void> {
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
}
