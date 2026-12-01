import { describe, expect, it } from "vitest";
import { ROUTES, SECURITY_ROUTES } from "../src/index";

describe("SECURITY_ROUTES (B1 security controls)", () => {
  it("has exactly 12 routes: 2 public sign-in code, 10 tenant", () => {
    expect(SECURITY_ROUTES.length).toBe(12);
    expect(SECURITY_ROUTES.filter((r) => r.auth === "public").length)
      .toBe(2);
    expect(SECURITY_ROUTES.filter((r) => r.auth === "tenant").length)
      .toBe(10);
  });
  it("the API has 531 routes: the prior 519 plus these 12", () => {
    expect(ROUTES.length).toBe(531);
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
