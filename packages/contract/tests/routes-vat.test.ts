import { describe, expect, it } from "vitest";
import {
  ROUTE_GROUPS,
  ROUTES,
  TaxCategoryCreate,
  TaxProfileBody,
  VAT_ROUTES,
} from "../src/index";

/** Every Plan 12 route id, in order; each task appends its own. */
export const VAT_ROUTE_IDS = [
  "getVatParameters", "getTaxProfile", "putTaxProfile",
  "listTaxCategories", "createTaxCategory", "updateTaxCategory",
  "listVatDocuments", "createVatDocument", "getVatDocument",
  "updateVatDocument", "voidVatDocument", "importExpenseVat", "checkTrn",
  "listEmployeeExpenseCases", "getEmployeeExpenseAssessment",
  "putEmployeeExpenseAssessment",
];

const profile = {
  legalName: "Sample Trading LLC", legalNameAr: null,
  trn: "100000000000003", vatRegisteredFrom: "2025-01-01",
  firstPeriodStart: "2026-01-01", periodMonths: 3, defaultEmirate: "DU",
  taxGroupMember: false, tradeLicenceNumber: null, einvoicingTin: null,
  lastAccountingPeriodEnd: null, lastAccountingPeriodRevenue: null,
  holidays: [], expenseCategoryMap: [],
};

describe("VAT_ROUTES", () => {
  it("lists exactly the Plan 12 ids in order", () => {
    expect(VAT_ROUTES.map((r) => r.id)).toEqual(VAT_ROUTE_IDS);
  });
  it("are tenant routes for owner or hr only, never DELETE", () => {
    for (const r of VAT_ROUTES) {
      expect(r.auth, r.id).toBe("tenant");
      expect(r.roles.every((x) => x === "owner" || x === "hr"), r.id)
        .toBe(true);
      expect(r.method as string, r.id).not.toBe("DELETE");
    }
  });
  it("join ROUTES as the last group", () => {
    expect(ROUTES).toEqual(ROUTE_GROUPS.flat());
    expect(ROUTE_GROUPS.at(-1)).toBe(VAT_ROUTES);
    expect(ROUTES.slice(-VAT_ROUTES.length)).toEqual([...VAT_ROUTES]);
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("putTaxProfile is owner only with MFA", () => {
    const r = VAT_ROUTES.find((x) => x.id === "putTaxProfile")!;
    expect(r.mfa).toBe(true);
    expect(r.roles).toEqual(["owner"]);
  });
});

describe("Task 6 schemas", () => {
  it("TaxProfileBody checks day 1 and the TRN shape", () => {
    expect(TaxProfileBody.safeParse(profile).success).toBe(true);
    const day = TaxProfileBody.safeParse({ ...profile,
      firstPeriodStart: "2026-01-15" });
    expect(day.success).toBe(false);
    expect(day.error?.issues[0]?.path).toEqual(["firstPeriodStart"]);
    expect(TaxProfileBody.safeParse({ ...profile, trn: "12345" }).success)
      .toBe(false);
  });
  it("TaxCategoryCreate refuses a reverse-charge sale", () => {
    const r = TaxCategoryCreate.safeParse({ code: "rc", name: "RC",
      nameAr: null, treatment: "reverse-charge", direction: "sale" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["direction"]);
  });
});
