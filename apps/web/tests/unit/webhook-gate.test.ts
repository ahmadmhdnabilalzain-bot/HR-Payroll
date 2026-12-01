import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { hookRouteAllowed, HOOK_SEATS } from "../../src/setup/access/hookGate";
import { canAddHook, HOOK_LIMIT } from "../../src/setup/access/hookList";

/**
 * Webhook pages: event types, add endpoint, and the record with its
 * signed-delivery tab and replay. Only HR and the General manager may
 * open them, and the new ones (event types, add) need the Webhooks
 * switch on. Each address is tested per seat, so a seat is refused when
 * it types the URL. SetupAccess.tsx calls hookRouteAllowed before its
 * switch, so removing that call makes these refusals stop applying in
 * the view. The registry (mayOpen) does not refuse IT here, because
 * nav/areas is not ours to change. Review item 5 (C4).
 */
const SEATS: Role[] = ["hr", "gm", "manager", "employee", "it"];
const PAGES: { name: string; rest: string[] }[] = [
  { name: "event types", rest: ["connections", "events"] },
  { name: "add endpoint", rest: ["connections", "hooks", "new"] },
  { name: "endpoint record", rest: ["connections", "hooks", "hook-001"] },
  { name: "signed-delivery tab", rest: ["connections", "hooks", "hook-001",
    "signed"] },
  { name: "replay (deliveries tab)", rest: ["connections", "hooks",
    "hook-001", "deliveries"] },
];

describe("webhook pages: refused by URL per seat, switch on", () => {
  beforeEach(() => mirrorFeatures({ ...FEATURE_OFF, webhooks: true }));
  afterEach(() => resetFeatures());

  it("HR and the General manager are the only seats given them", () => {
    expect(HOOK_SEATS).toEqual(["hr", "gm"]);
  });

  for (const page of PAGES) {
    for (const seat of SEATS) {
      const allowed = seat === "hr" || seat === "gm";
      it(`${page.name}: ${seat} is ${allowed ? "allowed" : "refused"}`,
        () => {
          expect(hookRouteAllowed(seat, page.rest)).toBe(allowed);
        });
    }
  }

  it("leaves other Setup connection pages to the registry", () => {
    expect(hookRouteAllowed("employee", ["connections", "keys"])).toBe(true);
    expect(hookRouteAllowed("employee", ["access", "users"])).toBe(true);
  });
});

describe("webhook new pages with the switch off", () => {
  afterEach(() => resetFeatures());

  it("refuses the event types page and the add page to every seat", () => {
    mirrorFeatures({ ...FEATURE_OFF, webhooks: false });
    for (const seat of SEATS) {
      expect(hookRouteAllowed(seat, ["connections", "events"]), seat)
        .toBe(false);
      expect(hookRouteAllowed(seat, ["connections", "hooks", "new"]), seat)
        .toBe(false);
    }
  });

  it("the endpoint record stays open to HR while the switch is off",
    () => {
      expect(hookRouteAllowed("hr", ["connections", "hooks", "hook-001"]))
        .toBe(true);
    });
});

describe("endpoint limit", () => {
  it("is ten endpoints per company", () => {
    expect(HOOK_LIMIT).toBe(10);
  });

  it("allows an add below ten and refuses it at ten", () => {
    expect(canAddHook(9)).toBe(true);
    expect(canAddHook(10)).toBe(false);
    expect(canAddHook(11)).toBe(false);
  });
});
