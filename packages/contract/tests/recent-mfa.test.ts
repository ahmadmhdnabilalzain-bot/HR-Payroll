import { describe, expect, it } from "vitest";
import { ERROR_STATUS } from "../src/errors";
import { ROUTES } from "../src/routes";

/**
 * A route that asks for a recent code must also ask for a code, and the
 * set is pinned: adding to it is a decision (LEDGER 24ai), not a side
 * effect. Not yet marked, and named so it is not forgotten: the pay-file
 * downloads and the account-correction sign-off (payrun/sif owners).
 */
const RECENT = ["approvePayRun", "changeUserRole", "createApiKey",
  "createWebhookEndpoint", "inviteUser", "putEmployeeBank",
  "putEmployeeSalary", "putPayRunChain", "putPaymentChannel",
  "rotateApiKey", "setWpsRoute", "submitPayment", "updateCompany"];

describe("recent-MFA routes", () => {
  it("are exactly the named ones, and each also needs MFA", () => {
    const marked = ROUTES.filter((r) => r.recentMfa);
    expect(marked.map((r) => r.id).sort()).toEqual(RECENT);
    for (const r of marked) expect(r.mfa, r.id).toBe(true);
  });

  it("the step-up route is a signed-in user route with no MFA of its own",
    () => {
      const r = ROUTES.find((x) => x.id === "stepUpMfa")!;
      expect([r.method, r.path, r.auth, r.mfa, r.recentMfa])
        .toEqual(["POST", "/v1/auth/mfa/step-up", "user", false, false]);
    });

  it("MFA_RECENT_REQUIRED is a 403", () => {
    expect(ERROR_STATUS.MFA_RECENT_REQUIRED).toBe(403);
  });
});
