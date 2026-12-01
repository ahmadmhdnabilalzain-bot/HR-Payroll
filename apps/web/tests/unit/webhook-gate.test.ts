import { describe, expect, it } from "vitest";
import type { Role } from "../../src/demo/state";
import { hookRouteAllowed, HOOK_SEATS } from "../../src/setup/access/hookGate";
import { canAddHook, HOOK_LIMIT } from "../../src/setup/access/hookList";

/**
 * Webhook pages: event types, add endpoint, and the record with its
 * signed-delivery tab and replay. Only HR and the General manager may
 * open them. Each address is tested per seat, so a seat is refused when
 * it types the URL. The route calls hookRouteAllowed (SetupAccess.tsx);
 * removing that call makes the refusals below stop being enforced in the
 * view. The registry's mayOpen does not refuse IT on the webhook pages
 * (nav/areas is not ours to change), so this guard is what refuses it.
 * Review item 5 (C4).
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

describe("webhook pages: refused by URL per seat", () => {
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
