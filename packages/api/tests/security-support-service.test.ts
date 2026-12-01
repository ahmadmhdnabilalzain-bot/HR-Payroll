import { describe, expect, it } from "vitest";
import {
  SUPPORT_SCOPES,
  type SupportScope,
  type SupportSeatGrant,
} from "@payroll/contract";
import {
  attemptOpen,
  createMemorySupportStore,
  grantSupportSeat,
  revokeSupportSeat,
  type SupportStore,
} from "../src/security/support-service";
import type { SupportRouteMap } from "../src/security/support-guard";
import { isPayRoute } from "../src/security/support-guard";

const NOW = Date.parse("2026-12-03T09:00:00+04:00");
const FROM_ISO = "2026-12-01T00:00:00+04:00";
const TO_ISO = "2026-12-08T00:00:00+04:00";

const PAY_ROUTES = ["pay.run", "payslip.view", "wps.export", "sif.file",
  "settlement.final", "salary.bands", "payments.batch", "reports.pay"];

function grant(over: Partial<SupportSeatGrant> & { id?: string } = {})
  : SupportSeatGrant & { id: string; grantedBy: string } {
  return { id: "sup-1", grantedBy: "HR manager",
    scopes: ["reports-read"], fromIso: FROM_ISO, toIso: TO_ISO,
    reason: "Fix a report export", supportName: "Demo Support",
    supportEmail: "support.demo@example.com", ...over };
}

/** A store with one seat holding every scope, active at NOW. */
function storeWithAllScopes(): SupportStore {
  const store = createMemorySupportStore();
  const r = grantSupportSeat(store, grant({
    scopes: [...SUPPORT_SCOPES] }), NOW);
  if (!r.ok) throw new Error(`setup failed: ${r.problem}`);
  return store;
}

/** Every pay route mapped to a scope, as a hostile route map would. */
function mapEveryPayRoute(): SupportRouteMap {
  const map: Record<string, SupportScope> = {};
  PAY_ROUTES.forEach((route, i) => {
    map[route] = SUPPORT_SCOPES[i % SUPPORT_SCOPES.length] as SupportScope;
  });
  return map;
}

describe("grantSupportSeat", () => {
  it("grants a sound seat, stores it and returns its audit record", () => {
    const store = createMemorySupportStore();
    const r = grantSupportSeat(store, grant(), NOW);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.seat.status).toBe("active");
    expect(store.seats()).toHaveLength(1);
    expect(r.audit).toEqual({ action: "support.seat-granted",
      seatId: "sup-1", at: NOW, actor: "HR manager" });
  });

  it("refuses a grant that names pay, and stores nothing", () => {
    const store = createMemorySupportStore();
    const bad = grantSupportSeat(store,
      { ...grant(), scopes: ["pay-run" as SupportScope] }, NOW);
    expect(bad).toEqual({ ok: false, problem: "PAY_NOT_GRANTABLE" });
    expect(store.seats()).toHaveLength(0);
  });

  it("refuses a repeated id, so a revoked seat cannot be re-granted", () => {
    const store = createMemorySupportStore();
    grantSupportSeat(store, grant(), NOW);
    const again = grantSupportSeat(store, grant(), NOW);
    expect(again).toEqual({ ok: false, problem: "ID_TAKEN" });
    expect(store.seats()).toHaveLength(1);
  });

  it("refuses a window longer than 30 days", () => {
    const store = createMemorySupportStore();
    const r = grantSupportSeat(store,
      grant({ toIso: "2027-02-01T00:00:00+04:00" }), NOW);
    expect(r).toEqual({ ok: false, problem: "WINDOW_TOO_LONG" });
  });
});

describe("revokeSupportSeat", () => {
  it("revokes a seat and returns its audit record with the actor", () => {
    const store = storeWithAllScopes();
    const r = revokeSupportSeat(store, "sup-1", NOW + 1000, "IT admin");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.seat.status).toBe("revoked");
    expect(r.audit).toEqual({ action: "support.seat-revoked",
      seatId: "sup-1", at: NOW + 1000, actor: "IT admin" });
  });

  it("refuses to revoke a seat that does not exist", () => {
    const store = storeWithAllScopes();
    expect(revokeSupportSeat(store, "nope", NOW, "IT admin"))
      .toEqual({ ok: false, problem: "NO_SEAT" });
  });
});

describe("attemptOpen", () => {
  it("opens a permitted route and logs one opened entry", () => {
    const store = storeWithAllScopes();
    const d = attemptOpen(store, "sup-1", "reports-read",
      "reports.sales", NOW, { "reports.sales": "reports-read" });
    expect(d.allowed).toBe(true);
    expect(d.reason).toBe("OPENED");
    expect(store.log()).toEqual([d.entry]);
    expect(store.log()[0]?.outcome).toBe("opened");
  });

  it("refuses a route not in the map with ROUTE_NOT_OPEN", () => {
    const store = storeWithAllScopes();
    const d = attemptOpen(store, "sup-1", "reports-read",
      "reports.sales", NOW, {});
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("ROUTE_NOT_OPEN");
    expect(store.log()).toHaveLength(1);
    expect(store.log()[0]?.outcome).toBe("refused");
  });

  it("refuses a revoked seat with REVOKED even for a permitted route", () => {
    const store = storeWithAllScopes();
    revokeSupportSeat(store, "sup-1", NOW, "IT admin");
    const d = attemptOpen(store, "sup-1", "reports-read",
      "reports.sales", NOW + 1, { "reports.sales": "reports-read" });
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("REVOKED");
    expect(store.log()).toHaveLength(1);
    expect(store.log()[0]?.outcome).toBe("refused");
  });

  it("refuses an unknown seat with NO_SEAT and still logs it", () => {
    const store = storeWithAllScopes();
    const d = attemptOpen(store, "ghost", "reports-read",
      "reports.sales", NOW, { "reports.sales": "reports-read" });
    expect(d.reason).toBe("NO_SEAT");
    expect(store.log()).toHaveLength(1);
  });
});

describe("SECURITY CHECK: pay is never opened", () => {
  it("names every pay route in the check list as a pay route", () => {
    for (const route of PAY_ROUTES) {
      expect(isPayRoute(route), route).toBe(true);
    }
  });

  it("refuses each pay route with PAY_NEVER, even when mapped", () => {
    const store = storeWithAllScopes();
    const routes = mapEveryPayRoute();
    for (const route of PAY_ROUTES) {
      for (const scope of SUPPORT_SCOPES) {
        const d = attemptOpen(store, "sup-1", scope, route, NOW, routes);
        expect(d.allowed, `${route} ${scope}`).toBe(false);
        expect(d.reason, `${route} ${scope}`).toBe("PAY_NEVER");
      }
    }
  });

  it("logs exactly one refused entry per refused pay attempt", () => {
    const store = storeWithAllScopes();
    const routes = mapEveryPayRoute();
    for (const route of PAY_ROUTES) {
      attemptOpen(store, "sup-1", "reports-read", route, NOW, routes);
    }
    const log = store.log();
    expect(log).toHaveLength(PAY_ROUTES.length);
    expect(log.every((e) => e.outcome === "refused")).toBe(true);
    expect(log.every((e) => e.reason === "PAY_NEVER")).toBe(true);
    expect(log.map((e) => e.route)).toEqual(PAY_ROUTES);
  });

  it("refuses pay even when the seat is revoked or not yet started", () => {
    const store = storeWithAllScopes();
    const routes = mapEveryPayRoute();
    revokeSupportSeat(store, "sup-1", NOW, "IT admin");
    const d = attemptOpen(store, "sup-1", "reports-read", "pay.run",
      NOW + 1, routes);
    expect(d.reason).toBe("PAY_NEVER");
  });

  it("refuses an unmapped pay route as PAY_NEVER, not ROUTE_NOT_OPEN", () => {
    const store = storeWithAllScopes();
    const d = attemptOpen(store, "sup-1", "reports-read", "salary.bands",
      NOW, {});
    expect(d.reason).toBe("PAY_NEVER");
    expect(store.log()).toHaveLength(1);
  });

  it("refuses a pay route with the seat holding every scope", () => {
    const store = storeWithAllScopes();
    const d = attemptOpen(store, "sup-1", "setup-read", "wps.export",
      NOW, { "wps.export": "setup-read" });
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("PAY_NEVER");
  });
});
