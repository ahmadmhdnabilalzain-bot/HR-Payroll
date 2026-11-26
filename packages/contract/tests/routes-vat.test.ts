import { describe, expect, it } from "vitest";
import {
  buildOpenApi,
  CHANNEL_ROUTES,
  ROUTE_GROUPS,
  ROUTES,
  SignedMoney,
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
  "listVatPeriods", "computeVatReturn", "getVatReturn",
  "putVatReturnInputs", "getVatReturnChecklist", "markVatReturnFiled",
  "exportVatReturn", "exportVatReturnDocuments",
  "listCtWorksheets", "createCtWorksheet", "getCtWorksheet",
  "updateCtWorksheet", "finaliseCtWorksheet",
  "getEinvoicingReadiness", "putEinvoicingReadiness",
  "listEinvoices", "createOutboundEinvoice", "getEinvoice", "sendEinvoice",
  "syncEinvoices",
  "getEinvoiceMatchSuggestions", "matchEinvoice", "unmatchEinvoice",
  "createPurchaseFromEinvoice",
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
  it("final: 40 routes, the id list in order", () => {
    expect(VAT_ROUTES.length).toBe(40);
    expect(VAT_ROUTE_IDS).toHaveLength(40);
  });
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
  it("join ROUTES as one group, just before the channels", () => {
    expect(ROUTES).toEqual(ROUTE_GROUPS.flat());
    const i = ROUTE_GROUPS.indexOf(VAT_ROUTES);
    expect(i).toBeGreaterThan(0);
    expect(ROUTE_GROUPS[i + 1]).toBe(CHANNEL_ROUTES);
    expect(ROUTE_GROUPS.at(-1)).toBe(CHANNEL_ROUTES);
    const at = ROUTES.indexOf(VAT_ROUTES[0]!);
    expect(ROUTES.slice(at, at + VAT_ROUTES.length)).toEqual([...VAT_ROUTES]);
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("putTaxProfile is owner only with MFA", () => {
    const r = VAT_ROUTES.find((x) => x.id === "putTaxProfile")!;
    expect(r.mfa).toBe(true);
    expect(r.roles).toEqual(["owner"]);
  });
});

describe("Task 9 routes", () => {
  const by = (id: string) => VAT_ROUTES.find((x) => x.id === id)!;
  it("marking filed is owner only with MFA", () => {
    expect(by("markVatReturnFiled")).toMatchObject({ mfa: true,
      roles: ["owner"] });
  });
  it("exports need MFA and answer JSON or CSV", () => {
    for (const id of ["exportVatReturn", "exportVatReturnDocuments"]) {
      expect(by(id)).toMatchObject({ mfa: true,
        contentType: "text/csv-optional", roles: ["owner", "hr"] });
    }
  });
  it("SignedMoney is signed and never -0.00", () => {
    expect(SignedMoney.safeParse("-12.00").success).toBe(true);
    expect(SignedMoney.safeParse("0.00").success).toBe(true);
    for (const bad of ["-0.00", "12", "--1.00"]) {
      expect(SignedMoney.safeParse(bad).success, bad).toBe(false);
    }
  });
});

describe("send retries are documented (M9)", () => {
  it("the Idempotency-Key parameter says to retry with a new key", () => {
    const op = (buildOpenApi().paths["/v1/einvoices/{id}/send"] as
      Record<string, { parameters: { name: string; schema: { description?:
        string } }[] }>).post!;
    const key = op.parameters.find((p) => p.name === "idempotency-key");
    expect(key?.schema.description).toMatch(/new Idempotency-Key/);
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
