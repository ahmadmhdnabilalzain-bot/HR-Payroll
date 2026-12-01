import { describe, expect, it } from "vitest";
import {
  CORE_ROUTES,
  DOCUMENT_ROUTES,
  FILE_BODY_LIMIT,
  ROUTES,
} from "../src/index";
import { PUBLIC_CHANNEL_IDS, PUBLIC_PRO_IDS } from "./route-ids";

function paramNames(path: string): string[] {
  return [...path.matchAll(/\{([a-zA-Z]+)\}/g)].map((m) => m[1] ?? "");
}

describe("ROUTES", () => {
  it("core has 87 routes (Plan 3's 50, Plan 6's 25, 3 salary file, " +
    "the step-up, the route choice, and the seven account recovery " +
    "routes of 24br)", () => {
    expect(CORE_ROUTES.length).toBe(87);
  });
  it("ids are unique", () => {
    const ids = ROUTES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("(method, path) pairs are unique", () => {
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("every path starts with /v1/", () => {
    for (const r of ROUTES) expect(r.path, r.id).toMatch(/^\/v1\//);
  });
  it("every {param} has a params schema key", () => {
    for (const r of ROUTES) {
      for (const p of paramNames(r.path)) {
        expect(r.params?.shape, r.id).toHaveProperty(p);
      }
    }
  });
  it("mfa routes are tenant routes (Plan 3 set fixed)", () => {
    for (const r of ROUTES.filter((x) => x.mfa)) {
      expect(r.auth, r.id).toBe("tenant");
    }
    expect(CORE_ROUTES.filter((x) => x.mfa).map((x) => x.id).sort())
      .toEqual(
      ["approvePayRun", "changeUserRole", "downloadSalaryFile",
        "downloadSifFile", "getEmployeeBank", "inviteUser",
        "putApprovalChain", "putEmployeeBank", "putEmployeeSalary",
        "resetUserMfa", "setWpsRoute", "updateCompany"]);
  });
  it("public routes are the six plus the listed channel ids", () => {
    const ids = ROUTES.filter((r) => r.auth === "public").map((r) => r.id);
    expect(ids.sort()).toEqual(["acceptInvite", "confirmPasswordReset",
      "health", "login", "requestPasswordReset", "sendSignInCode", "signup",
      "verifySignInCode", ...PUBLIC_CHANNEL_IDS, ...PUBLIC_PRO_IDS].sort());
    const pub = ROUTES.filter((r) => r.auth === "public" &&
      !PUBLIC_CHANNEL_IDS.includes(r.id) &&
      !PUBLIC_PRO_IDS.includes(r.id))
      .map((r) => `${r.method} ${r.path}`).sort();
    expect(pub).toEqual([
      "GET /v1/health",
      "POST /v1/auth/accept-invite",
      "POST /v1/auth/login",
      "POST /v1/auth/password-reset",
      "POST /v1/auth/password-reset/confirm",
      "POST /v1/auth/sign-in-code",
      "POST /v1/auth/sign-in-code/verify",
      "POST /v1/signup",
    ]);
  });
  it("POST /v1/pay-runs declares Idempotency-Key", () => {
    const r = ROUTES.find((x) => x.method === "POST" &&
      x.path === "/v1/pay-runs");
    expect(r?.headers?.shape).toHaveProperty("idempotency-key");
    const h = r!.headers!;
    expect(h.safeParse({ "idempotency-key": "k" }).success).toBe(true);
    expect(h.safeParse({ "idempotency-key": "x".repeat(101) }).success)
      .toBe(false);
  });
  it("tenant routes carry roles; user and public routes carry none", () => {
    for (const r of ROUTES) {
      if (r.auth === "tenant") expect(r.roles.length, r.id).toBeGreaterThan(0);
      else expect(r.roles, r.id).toEqual([]);
    }
  });
  it("owner-only routes are the eight", () => {
    const owner = CORE_ROUTES.filter((r) => r.roles.length === 1)
      .map((r) => r.id).sort();
    expect(owner).toEqual(["approvePayRun", "changeUserRole", "inviteUser",
      "listUsers", "putApprovalChain", "resetUserMfa", "setWpsRoute",
      "updateCompany"]);
  });
  it("only the two salary file downloads are text/plain", () => {
    const text = CORE_ROUTES.filter((r) => r.contentType === "text/plain");
    expect(text.map((r) => r.id).sort()).toEqual(
      ["downloadSalaryFile", "downloadSifFile"]);
  });
  it("binary routes are GETs; the upload has a 7.5 MB body limit", () => {
    const binary = CORE_ROUTES.filter((r) => r.contentType === "binary");
    expect(binary.map((r) => r.id)).toEqual(["downloadReceipt"]);
    for (const r of binary) expect(r.method, r.id).toBe("GET");
    const up = ROUTES.find((r) => r.id === "uploadReceipt");
    expect(up?.bodyLimit).toBe(7_500_000);
    expect(up?.status).toBe(201);
  });
  it("changing an approval chain is owner-only with MFA", () => {
    const r = ROUTES.find((x) => x.id === "putApprovalChain");
    expect(r?.mfa).toBe(true);
    expect(r?.roles).toEqual(["owner"]);
  });
  it("the five expense reports are owner and hr only", () => {
    const ids = ["expenseSummary", "expenseVatRegister", "expenseAging",
      "expenseUnpaid", "expensePayouts"];
    for (const id of ids) {
      expect(ROUTES.find((r) => r.id === id)?.roles, id)
        .toEqual(["owner", "hr"]);
    }
    const csv = ROUTES.filter((r) => r.contentType === "text/csv-optional"
      && r.id.startsWith("expense")).map((r) => r.id).sort();
    expect(csv).toEqual(["expensePayouts", "expenseSummary",
      "expenseVatRegister"]);
    // Slice D's seven finance reports answer CSV too, read only.
    const ledger = ROUTES.filter((r) => r.contentType === "text/csv-optional"
      && r.id.startsWith("ledger")).map((r) => r.id).sort();
    expect(ledger).toEqual(["ledgerBalanceSheet", "ledgerByDimension",
      "ledgerCashView", "ledgerCloseChecklist", "ledgerGeneralLedger",
      "ledgerProfitAndLoss", "ledgerTrialBalance"]);
    expect(ROUTES.filter((r) => r.id.startsWith("ledger")
      && r.path.includes("/reports/")).every((r) => r.method === "GET"))
      .toBe(true);
  });
});

describe("DOCUMENT_ROUTES (Plan 7)", () => {
  it("has 35 routes, each in ROUTES exactly once", () => {
    expect(DOCUMENT_ROUTES.length).toBe(35);
    for (const d of DOCUMENT_ROUTES) {
      expect(ROUTES.filter((r) => r.id === d.id).length, d.id).toBe(1);
    }
  });
  it("binary routes are the three downloads, all GET", () => {
    const binary = DOCUMENT_ROUTES.filter((r) =>
      r.contentType === "binary");
    expect(binary.map((r) => r.id).sort()).toEqual([
      "employeeDocumentDownload", "letterDownload", "libraryDownload"]);
    for (const r of binary) expect(r.method, r.id).toBe("GET");
  });
  it("the upload has the file body limit; every route is a tenant route",
    () => {
      const up = DOCUMENT_ROUTES.find((r) => r.id === "fileUpload");
      expect(up?.bodyLimit).toBe(FILE_BODY_LIMIT);
      expect(up?.status).toBe(201);
      for (const r of DOCUMENT_ROUTES) expect(r.auth, r.id).toBe("tenant");
    });
  it("owner-only routes are settings and the native review", () => {
    const owner = DOCUMENT_ROUTES.filter((r) => r.roles.length === 1)
      .map((r) => r.id).sort();
    expect(owner).toEqual(["documentSettingsPut",
      "emiratisationSettingsPut", "letterTemplateNativeReview"]);
  });
});
