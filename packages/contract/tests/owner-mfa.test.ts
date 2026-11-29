import { describe, expect, it } from "vitest";
import { ROUTES } from "../src/index";

/**
 * Security review 1: an owner-only write is a step-up route. A route
 * that lacks `mfa: true` must be named here with a reason, so a new
 * one is a decision, never an accident.
 */
const NO_STEP_UP: Readonly<Record<string, string>> = {};

const ownerWrites = () => ROUTES.filter((r) => r.auth === "tenant" &&
  r.roles.length === 1 && r.roles[0] === "owner" && r.method !== "GET");

describe("owner-only writes need an MFA session", () => {
  it("every owner-only write has mfa: true or a reason", () => {
    const loose = ownerWrites().filter((r) => !r.mfa &&
      !(r.id in NO_STEP_UP)).map((r) => r.id);
    expect(loose).toEqual([]);
  });

  it("the allow-list names only real routes that lack mfa", () => {
    for (const id of Object.keys(NO_STEP_UP)) {
      const r = ROUTES.find((x) => x.id === id);
      expect(r, id).toBeDefined();
      expect(r!.mfa, id).toBe(false);
    }
  });

  it("the seven routes named by the review are step-up", () => {
    for (const id of ["inviteUser", "updateCompany", "documentSettingsPut",
      "letterTemplateNativeReview", "emiratisationSettingsPut",
      "testWebhookEndpoint", "redeliverWebhook"]) {
      expect(ROUTES.find((r) => r.id === id)!.mfa, id).toBe(true);
    }
  });
});
