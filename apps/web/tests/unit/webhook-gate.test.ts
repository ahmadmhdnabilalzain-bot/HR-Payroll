import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import { HOOK_LIST_SEATS, HOOK_SEATS, hookRouteAllowed }
  from "../../src/setup/access/hookGate";
import { canAddHook, HOOK_LIMIT } from "../../src/setup/access/hookList";

/**
 * Webhook pages. The new ones (event types, add endpoint, and the
 * record's signed-delivery tab and replay) are HR and the General
 * manager only; the event types and add pages also need the Webhooks
 * switch on. The endpoint list and the endpoint record existed before
 * C4, and the IT manager had them: they stay open to IT by address (the
 * same access as before, restored after C4 review item 5 refused IT).
 * Each address is tested per seat, so a seat is refused when it types
 * the URL. SetupAccess.tsx calls hookRouteAllowed before its switch.
 */
const SEATS: Role[] = ["hr", "gm", "manager", "employee", "it"];
const PAGES: { name: string; rest: string[] }[] = [
  { name: "event types", rest: ["connections", "events"] },
  { name: "add endpoint", rest: ["connections", "hooks", "new"] },
  { name: "endpoint list", rest: ["connections", "hooks"] },
  { name: "endpoint record", rest: ["connections", "hooks", "hook-001"] },
  { name: "signed-delivery tab", rest: ["connections", "hooks", "hook-001",
    "signed"] },
  { name: "endpoint deliveries tab (replay is HR and GM only)",
    rest: ["connections", "hooks", "hook-001", "deliveries"] },
];

/** The pages that existed before C4, and the seats that had them. */
const EXISTING = ["endpoint list", "endpoint record",
  "endpoint deliveries tab (replay is HR and GM only)"];

describe("webhook pages: refused by URL per seat, switch on", () => {
  beforeEach(() => mirrorFeatures({ ...FEATURE_OFF, webhooks: true }));
  afterEach(() => resetFeatures());

  it("HR and the General manager are the only seats given the new ones",
    () => {
      expect(HOOK_SEATS).toEqual(["hr", "gm"]);
    });

  it("the IT manager keeps the endpoint list and record, as before C4",
    () => {
      expect(HOOK_LIST_SEATS).toEqual(["hr", "gm", "it"]);
    });

  for (const page of PAGES) {
    for (const seat of SEATS) {
      const allowed = EXISTING.includes(page.name)
        ? HOOK_LIST_SEATS.includes(seat) : HOOK_SEATS.includes(seat);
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
