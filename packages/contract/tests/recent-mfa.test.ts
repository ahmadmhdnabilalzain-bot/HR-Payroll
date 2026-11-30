import { describe, expect, it } from "vitest";
import { ERROR_STATUS } from "../src/errors";
import { ROUTES } from "../src/routes";

/**
 * A route that asks for a recent code must also ask for a code, and the
 * set is pinned: adding to it is a decision (LEDGER 24ai, 24br), not a
 * side effect. Reads that reveal a full account number or a pay file,
 * and every step that moves money or changes who may act, ask for a
 * code from the last MFA_RECENT_MINUTES minutes.
 */
const RECENT = ["addSsoDomain", "approvePayRun", "bookMonthEnd",
  "changeUserRole", "createApiKey", "createWebhookEndpoint", "decideOffer",
  "downloadOtherPaymentFile", "downloadSalaryFile", "downloadSifFile",
  "getEmployeeBank", "inviteUser", "linkUserEmployee",
  "pinPostingWorker", "postJournalDraft",
  "putApprovalChain", "putEmployeeBank", "putEmployeeSalary",
  "putOtherPaymentChain", "putPayGroupChain", "putPayRunChain",
  "putPaymentChannel",
  "putPayrollPolicy", "putSsoSettings",
  "redeliverWebhook", "repostPostingSource", "resetUserMfa",
  "revokeExitAccess",
  "rotateApiKey", "rotateWebhookSecret", "setAccrualMethod",
  "setBiAllowList",
  "setWpsRoute", "signOffAccountCorrection", "signOffMonthEnd",
  "signOffPostingRule", "submitPayment", "updateApiKey", "updateCompany",
  "updateWebhookEndpoint", "verifySsoDomain"];

/**
 * Routes that need a code but not a recent one, each with the reason.
 * A new `mfa` route is in RECENT or here, never in neither.
 */
const STICKY: Readonly<Record<string, string>> = {
  declineAccountCorrection: "a decline moves no money",
  documentSettingsPut: "document settings, no pay or access effect",
  emiratisationSettingsPut: "quota settings, no pay or access effect",
  letterTemplateNativeReview: "a review mark on a template",
  listWfhLocations: "a read of office places",
  putChannelSettings: "notification settings",
  putInboundSettings: "inbound mail settings",
  putPayLeaverSettings: "leaver pay defaults; owner-only, still MFA-gated",
  putAlertRules: "who is told about errors; no pay or access effect",
  revokeApiKey: "protective: it only removes access",
  rotateInboundAddress: "changes where mail goes, reveals nothing",
  testWebhookEndpoint: "sends a fixed sample event",
  updateWfhSettings: "work-from-home settings",
};

describe("recent-MFA routes", () => {
  it("are exactly the named ones, and each also needs MFA", () => {
    const marked = ROUTES.filter((r) => r.recentMfa);
    expect(marked.map((r) => r.id).sort()).toEqual(RECENT);
    for (const r of marked) expect(r.mfa, r.id).toBe(true);
  });

  it("every other MFA route is named as sticky, with a reason", () => {
    const sticky = ROUTES.filter((r) => r.mfa && !r.recentMfa)
      .map((r) => r.id).sort();
    expect(sticky).toEqual(Object.keys(STICKY).sort());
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
