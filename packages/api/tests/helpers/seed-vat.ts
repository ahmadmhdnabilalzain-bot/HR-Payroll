import type { App } from "../../src/http/context";
import { approvedClaim, meal, setupExpenses } from "./expense-fixtures";
import type { Seeded, SeedUser } from "./seed";
import { call, type Clock } from "./test-app";

type Ctx = { app: App; clock: Clock };

export const SEED_TRN = "100000000000003";

/** The Task 6 profile body (PUT form without expectedVersion). */
export function vatProfile(over: Record<string, unknown> = {}) {
  return { legalName: "Sample Trading LLC", legalNameAr: null,
    trn: SEED_TRN, vatRegisteredFrom: "2025-01-01",
    firstPeriodStart: "2026-01-01", periodMonths: 3,
    defaultEmirate: "DU", taxGroupMember: false,
    tradeLicenceNumber: null, einvoicingTin: null,
    lastAccountingPeriodEnd: "2025-12-31",
    lastAccountingPeriodRevenue: "2000000.00", holidays: [],
    expenseCategoryMap: [], ...over };
}

export interface VatSeed {
  categories: { stdSales: string; zeroSales: string; exemptSales: string;
    stdPurchases: string; rcServices: string };
  profileVersion: number;
}

const CATEGORIES = [
  ["stdSales", "std-sales", "standard", "sale"],
  ["zeroSales", "zero-sales", "zero-rated", "sale"],
  ["exemptSales", "exempt-sales", "exempt", "sale"],
  ["stdPurchases", "std-purchases", "standard", "purchase"],
  ["rcServices", "rc-services", "reverse-charge", "purchase"],
] as const;

async function must(p: Promise<{ status: number; text: string;
  body: any }>, want: number) {
  const r = await p;
  if (r.status !== want) throw new Error(`${r.status} ${r.text}`);
  return r.body;
}

export function asUser(ctx: Ctx, s: Seeded, u: SeedUser) {
  return (method: string, path: string, body?: unknown,
    headers?: Record<string, string>) =>
    call(ctx.app, u.token, s.companyId, method, path, body, headers);
}

export interface VatClaimSeed extends VatSeed {
  claimId: string;
  itemId: string;
  meals: string;
}

/**
 * `seedVat` plus one approved expense claim item (meals, 2026-10-15,
 * 105.00 with VAT 5.00, supplier TRN 100000000000011) whose expense
 * category is mapped to `std-purchases`.
 */
export async function seedVatWithClaim(ctx: Ctx, s: Seeded)
  : Promise<VatClaimSeed> {
  const cats = await setupExpenses(ctx, s);
  const claimId = await approvedClaim(ctx, s.employee, s.manager, s,
    [meal(cats, "105.00", { date: "2026-10-15", vatAmount: "5.00",
      supplierTrn: "100000000000011", supplierName: "Cafe" })]);
  const claim = await must(asUser(ctx, s, s.hr)("GET",
    `/v1/expense-claims/${claimId}`), 200);
  const v = await seedVat(ctx, s, { expenseCategoryMap: [] });
  const map = [{ expenseCategoryId: cats.meals,
    taxCategoryId: v.categories.stdPurchases }];
  const p = await must(asUser(ctx, s, s.owner)("PUT", "/v1/tax-profile",
    { ...vatProfile({ expenseCategoryMap: map }),
      expectedVersion: v.profileVersion }), 200);
  return { ...v, profileVersion: p.version, claimId,
    itemId: claim.items[0].id, meals: cats.meals };
}

/** Profile (owner, MFA) and one tax category per treatment (hr). */
export async function seedVat(ctx: Ctx, s: Seeded,
  over: Record<string, unknown> = {}): Promise<VatSeed> {
  const hr = asUser(ctx, s, s.hr);
  const ids: Record<string, string> = {};
  for (const [key, code, treatment, direction] of CATEGORIES) {
    const c = await must(hr("POST", "/v1/tax-categories", { code,
      name: code, nameAr: null, treatment, direction }), 201);
    ids[key] = c.id;
  }
  const p = await must(asUser(ctx, s, s.owner)("PUT", "/v1/tax-profile",
    { ...vatProfile(over), expectedVersion: 0 }), 200);
  return { categories: ids as VatSeed["categories"],
    profileVersion: p.version };
}
