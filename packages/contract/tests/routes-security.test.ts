import { describe, expect, it } from "vitest";
import { ROUTES, SECURITY_ROUTES } from "../src/index";

describe("SECURITY_ROUTES (B1 security controls)", () => {
  it("has exactly 13 routes: 2 public sign-in code, 11 tenant", () => {
    expect(SECURITY_ROUTES.length).toBe(13);
    expect(SECURITY_ROUTES.filter((r) => r.auth === "public").length)
      .toBe(2);
    expect(SECURITY_ROUTES.filter((r) => r.auth === "tenant").length)
      .toBe(11);
  });
  it("the API has 538 routes: the prior 519, these 13, and 6 merged " +
    "from integration-s2", () => {
    expect(ROUTES.length).toBe(538);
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
