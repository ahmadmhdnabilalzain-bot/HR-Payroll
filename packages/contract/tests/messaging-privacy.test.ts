import { describe, expect, it } from "vitest";
import {
  ERROR_STATUS,
  EXAMPLES,
  MESSAGING_ROUTES,
  MessagingDemoSend,
  MessagingOptInSet,
  PRIVACY_ROUTES,
  PrivacyRemovalCreate,
  ROUTES,
  SCHEMAS,
} from "../src/index";

/**
 * The messaging channel and removal on request (24cw, 24dc, 24dn).
 * The table entries are pinned here on purpose: adding or changing one
 * of these routes is a decision.
 */
describe("MESSAGING_ROUTES and PRIVACY_ROUTES", () => {
  it("are the ten named routes, all in ROUTES", () => {
    expect([...MESSAGING_ROUTES, ...PRIVACY_ROUTES]
      .map((r) => `${r.id} ${r.method} ${r.path}`)).toEqual([
      "getMessagingOptIn GET /v1/messaging/opt-in",
      "setMessagingOptIn PUT /v1/messaging/opt-in",
      "getMessagingSettings GET /v1/messaging/settings",
      "putMessagingSettings PUT /v1/messaging/settings",
      "listMessagingLog GET /v1/messaging/log",
      "sendDemoMessage POST /v1/messaging/demo-send",
      "getPrivacyRemovalSettings GET /v1/privacy/removal-settings",
      "createPrivacyRemoval POST /v1/privacy/removals",
      "listPrivacyRemovals GET /v1/privacy/removals",
      "decidePrivacyRemoval POST /v1/privacy/removals/{id}/decision",
    ]);
    for (const r of [...MESSAGING_ROUTES, ...PRIVACY_ROUTES]) {
      expect(ROUTES).toContain(r);
    }
  });

  it("the IT seat is never admitted; HR and the owner run the channel " +
    "and the decisions", () => {
    for (const r of [...MESSAGING_ROUTES, ...PRIVACY_ROUTES]) {
      expect(r.auth, r.id).toBe("tenant");
      expect(r.roles, r.id).not.toContain("it");
    }
    for (const id of ["getMessagingSettings", "putMessagingSettings",
      "listMessagingLog", "sendDemoMessage", "decidePrivacyRemoval"]) {
      const r = ROUTES.find((x) => x.id === id)!;
      expect([...r.roles].sort(), id).toEqual(["hr", "owner"]);
    }
  });

  it("refusals have stable codes", () => {
    expect(ERROR_STATUS.PRIVACY_REMOVAL_OFF).toBe(403);
    expect(ERROR_STATUS.PRIVACY_REMOVAL_DECIDED).toBe(409);
    expect(ERROR_STATUS.MESSAGING_NOT_OPTED_IN).toBe(409);
    expect(ERROR_STATUS.MESSAGING_PHONE_INVALID).toBe(422);
  });

  it("every schema is registered and has a valid example", () => {
    for (const n of ["MessagingOptIn", "MessagingOptInSet",
      "MessagingSettings", "MessagingSettingsPut", "MessagingDemoSend",
      "MessagingLogEntry", "MessagingLog", "PrivacyRemovalSettings",
      "PrivacyRemovalCreate", "PrivacyRemovalDecide",
      "PrivacyRemovalReport", "PrivacyRemovalRequest",
      "PrivacyRemovalList"]) {
      expect(SCHEMAS[n], n).toBeDefined();
      expect(SCHEMAS[n]!.safeParse(EXAMPLES[n]).success, n).toBe(true);
    }
  });
});

describe("what a body may carry", () => {
  it("opting in needs a phone; opting out does not; no other field",
    () => {
      expect(MessagingOptInSet.safeParse({ optIn: true }).success)
        .toBe(false);
      expect(MessagingOptInSet.safeParse({ optIn: false }).success)
        .toBe(true);
      expect(MessagingOptInSet.safeParse({ optIn: false,
        name: "x" }).success).toBe(false);
      expect(MessagingOptInSet.safeParse({ optIn: true,
        phone: "call me" }).success).toBe(false);
    });

  it("a send has no name, number or text field", () => {
    const ok = EXAMPLES.MessagingDemoSend as Record<string, unknown>;
    expect(MessagingDemoSend.safeParse(ok).success).toBe(true);
    for (const k of ["name", "to", "phone", "body", "text", "email"]) {
      expect(MessagingDemoSend.safeParse({ ...ok, [k]: "x" }).success, k)
        .toBe(false);
    }
  });

  it("a removal request names a person and one of four reasons",
    () => {
      const ok = EXAMPLES.PrivacyRemovalCreate as Record<string, unknown>;
      expect(PrivacyRemovalCreate.safeParse(ok).success).toBe(true);
      expect(PrivacyRemovalCreate.safeParse({ ...ok,
        reason: "free text about me" }).success).toBe(false);
      expect(PrivacyRemovalCreate.safeParse({ ...ok,
        note: "x" }).success).toBe(false);
    });

  it("no example carries a phone, e-mail or national id", () => {
    const names = Object.keys(EXAMPLES).filter((n) =>
      /^(Messaging|PrivacyRemoval)/.test(n) && n !== "MessagingOptInSet");
    const text = JSON.stringify(names.map((n) => EXAMPLES[n]));
    expect(text).not.toMatch(/@|\+\d|784\d{12}/);
  });
});
