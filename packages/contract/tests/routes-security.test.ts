import { describe, expect, it } from "vitest";
import { ROUTES, SECURITY_ROUTES } from "../src/index";

describe("SECURITY_ROUTES (B1 security controls)", () => {
  // 15 before the IT clear route (clearSignInPhone) was added: +1.
  it("has exactly 16 routes: 2 public sign-in code, 14 tenant", () => {
    expect(SECURITY_ROUTES.length).toBe(16);
    expect(SECURITY_ROUTES.filter((r) => r.auth === "public").length)
      .toBe(2);
    expect(SECURITY_ROUTES.filter((r) => r.auth === "tenant").length)
      .toBe(14);
  });
  // The total was 538 before the two person-scoped routes; the earlier
  // figure of 532 in this file was already out of date.
  // 540 before clearSignInPhone: +1.
  it("the API has 541 routes", () => {
    expect(ROUTES.length).toBe(541);
  });
  it("no security route is an MFA route (switches, not step-up)", () => {
    expect(SECURITY_ROUTES.filter((r) => r.mfa).length).toBe(0);
  });
  it("no pay route carries a security route id", () => {
    for (const r of SECURITY_ROUTES) {
      expect(/pay|payroll|salary|payslip|payment|wps|sif/i.test(r.path),
        r.id).toBe(false);
    }
  });
});
