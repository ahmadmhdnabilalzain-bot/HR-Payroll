import { afterEach, describe, expect, it } from "vitest";
import { ALL_AREAS } from "../../src/nav/areas";
import { areasFor, isReachable } from "../../src/nav/registry";
import {
  FEATURE_OFF,
  featureAreaOn,
  mirrorFeatures,
  resetFeatures,
} from "../../src/feature-switch/mirror";

afterEach(() => resetFeatures());

const area = (id: string) => {
  const a = ALL_AREAS.find((x) => x.id === id);
  if (a === undefined) throw new Error(`no area ${id}`);
  return a;
};

const SSO = ["setup.sso"];
const WEBHOOKS = ["setup.hook-events", "setup.hook-add"];
// Live before this branch: never switched off by a C4 switch.
const LIVE = ["setup.hooks", "setup.notify-email", "me.notify-email"];
const MAILBOX = "me.demo-mailbox";

describe("C4 switches: navigation with every switch off", () => {
  it("hides the single sign-on area while its switch is off", () => {
    for (const id of SSO) expect(isReachable(area(id), "hr"), id)
      .toBe(false);
  });

  it("hides the webhook pages while the Webhooks switch is off", () => {
    for (const id of WEBHOOKS) expect(isReachable(area(id), "hr"), id)
      .toBe(false);
  });

  it("hides the demo mailbox while the notices switch is off", () => {
    expect(isReachable(area(MAILBOX), "hr")).toBe(false);
    expect(areasFor("hr").map((a) => a.id)).not.toContain(MAILBOX);
    mirrorFeatures({ ...FEATURE_OFF, notices: true });
    expect(isReachable(area(MAILBOX), "hr")).toBe(true);
  });

  it("keeps the live Webhooks and notices pages reachable", () => {
    for (const id of LIVE) expect(isReachable(area(id), "hr"), id)
      .toBe(true);
  });

  it("leaves C4 areas out of the Setup panel and search", () => {
    const ids = areasFor("hr", "setup").map((a) => a.id);
    for (const id of [...SSO, ...WEBHOOKS]) expect(ids, id)
      .not.toContain(id);
    expect(ids).toContain("setup.hooks");
    expect(ids).toContain("setup.notify-email");
  });
});

describe("C4 switches: navigation once each switch is on", () => {
  it("shows the sso area for HR and the GM, and never for IT", () => {
    mirrorFeatures({ ...FEATURE_OFF, sso: true });
    expect(isReachable(area("setup.sso"), "hr")).toBe(true);
    expect(isReachable(area("setup.sso"), "gm")).toBe(true);
    expect(isReachable(area("setup.sso"), "it")).toBe(false);
  });

  it("shows the webhook pages only once the Webhooks switch is on", () => {
    mirrorFeatures({ ...FEATURE_OFF, webhooks: true });
    for (const id of WEBHOOKS) expect(isReachable(area(id), "hr"), id)
      .toBe(true);
    expect(isReachable(area("setup.sso"), "hr")).toBe(false);
    const ids = areasFor("hr", "setup").map((a) => a.id);
    for (const id of WEBHOOKS) expect(ids, id).toContain(id);
  });

  it("does not show the webhook pages for the sso switch", () => {
    mirrorFeatures({ ...FEATURE_OFF, sso: true });
    for (const id of WEBHOOKS) expect(isReachable(area(id), "hr"), id)
      .toBe(false);
  });
});

describe("C4 switches: the mirror", () => {
  it("maps the three ids to their areas, and a prefix to its switch", () => {
    expect(featureAreaOn("setup.sso")).toBe(false);
    expect(featureAreaOn("setup.hook-events")).toBe(false);
    expect(featureAreaOn("sso.session")).toBe(false);
    expect(featureAreaOn("webhooks.delivery")).toBe(false);
    expect(featureAreaOn("notices.digest")).toBe(false);
    expect(featureAreaOn("me.demo-mailbox")).toBe(false);
    expect(featureAreaOn("setup.hooks")).toBe(true);
    expect(featureAreaOn("setup.notify-email")).toBe(true);
    mirrorFeatures({ ...FEATURE_OFF, notices: true });
    expect(featureAreaOn("notices.digest")).toBe(true);
    expect(featureAreaOn("webhooks.delivery")).toBe(false);
  });
});
