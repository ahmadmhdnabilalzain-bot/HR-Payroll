import { describe, expect, it } from "vitest";
import {
  CHANNEL_DEFAULTS,
  CHANNEL_DEFAULTS_NOTE,
  CHANNEL_ROUTES,
  ChannelSettingsBody,
  ROUTE_GROUPS,
  ROUTES,
} from "../src/index";

/** Every Plan 13 route id, in task order (each task appends). */
const CHANNEL_ROUTE_IDS = [
  "getChannelSettings", "putChannelSettings",
  "listNotifications", "markNotificationsRead", "getNotificationPrefs",
  "putNotificationPrefs", "listNotificationDeliveries",
  "listNotificationTemplates",
  "getMyChannels", "startWhatsAppOptIn", "verifyWhatsAppOptIn",
  "withdrawWhatsAppOptIn", "whatsAppHookVerify", "whatsAppHook",
  "getInboundSettings", "putInboundSettings", "rotateInboundAddress",
  "inboundEmailHook", "listInboundItems", "getInboundItem",
  "downloadInboundAttachment", "acceptInboundItem", "dismissInboundItem",
  "listCalendarFeeds", "createCalendarFeed", "revokeCalendarFeed",
  "getCalendarFeed", "ssoStart", "ssoCallback", "ssoLinkStart",
  "listSsoIdentities", "unlinkSsoIdentity", "getSsoSettings",
  "putSsoSettings", "addSsoDomain", "verifySsoDomain",
  "listWebhookEndpoints", "createWebhookEndpoint",
  "updateWebhookEndpoint", "rotateWebhookSecret", "testWebhookEndpoint",
  "listWebhookDeliveries", "redeliverWebhook", "listApiKeys",
  "createApiKey", "updateApiKey", "rotateApiKey", "revokeApiKey",
  "getOpenApi", "getDeveloperGuide",
];

describe("CHANNEL_ROUTES", () => {
  it("holds exactly the channel ids in task order", () => {
    expect(CHANNEL_ROUTES.map((r) => r.id)).toEqual(CHANNEL_ROUTE_IDS);
  });
  it("is one route group (once, by identity), every entry in ROUTES",
    () => {
      // Plan 17 appends its group after this one (Task 1).
      expect(ROUTE_GROUPS.filter((g) => g === CHANNEL_ROUTES).length)
        .toBe(1);
      for (const r of CHANNEL_ROUTES) expect(ROUTES).toContain(r);
      const at = ROUTES.indexOf(CHANNEL_ROUTES[0]!);
      expect(ROUTES.slice(at, at + CHANNEL_ROUTES.length)).toEqual(
        [...CHANNEL_ROUTES]);
    });
  it("no (method, path) pair repeats and no route is DELETE", () => {
    const keys = ROUTES.map((r) => `${r.method} ${r.path}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(ROUTES.filter((r) => (r.method as string) === "DELETE"))
      .toEqual([]);
  });
});

describe("channel settings", () => {
  it("defaults parse and are labelled product defaults", () => {
    expect(ChannelSettingsBody.safeParse(CHANNEL_DEFAULTS).success)
      .toBe(true);
    expect(ChannelSettingsBody.safeParse({ ...CHANNEL_DEFAULTS,
      whatsappDailyCap: -1 }).success).toBe(false);
    expect(CHANNEL_DEFAULTS_NOTE).toContain("not provider limits");
  });
  it("putting settings is owner-only with MFA", () => {
    const put = CHANNEL_ROUTES.find((r) => r.id === "putChannelSettings");
    expect(put?.roles).toEqual(["owner"]);
    expect(put?.mfa).toBe(true);
  });
});
