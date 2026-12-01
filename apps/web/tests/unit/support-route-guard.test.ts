import type { SupportScope, SupportSeat } from "@payroll/contract";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FEATURE_OFF, mirrorFeatures, resetFeatures }
  from "../../src/feature-switch/mirror";
import type { AreaRoute } from "../../src/nav/types";
import { mayOpen } from "../../src/nav/registry";
import { seatOf, type Seat, type Viewer } from "../../src/nav/seats";
import { MONEY_SECTIONS, supportIdOf, supportPathDecision,
  supportViewerOf } from "../../src/nav/support-route-guard";

/**
 * The support route guard, tested through the shell's registry function
 * (mayOpen), so a removed wiring fails these tests. The base role is
 * "employee" (the seat's real role, sign-in.ts); the guard must judge by
 * the seat alone, never by the role.
 */

// The support feature is switched on for these tests; the switched-off
// case is at the end of the file.
beforeEach(() => mirrorFeatures({ ...FEATURE_OFF, "support-access": true }));
afterEach(() => resetFeatures());

const NOW = Date.parse("2026-12-01T09:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const ALL: SupportScope[] = ["reports-read", "helpdesk-read", "setup-read"];

const seat = (over: Partial<SupportSeat> = {}): SupportSeat => ({
  id: "sup-1", scopes: ALL, fromMs: NOW - DAY, toMs: NOW + DAY,
  grantedBy: "hr", revokedAt: null, status: "active",
  supportName: "Demo Support Engineer",
  supportEmail: "support.demo@example.com", ...over,
});

const viewer = (seats: SupportSeat[], id = "sup-1", now = NOW): Viewer => ({
  role: "employee", grants: [], support: { seatId: id, seats, now } });

/** "#/reports/audit" -> the route the shell parses. */
const at = (hash: string): AreaRoute => {
  const [section, ...rest] = hash.replace(/^#\//, "").split("/");
  return { section, rest } as AreaRoute;
};

const PAY_HASHES = ["#/pay-run", "#/pay-run/review", "#/pay-run/approve",
  "#/payments", "#/payables", "#/ledger", "#/otherpay", "#/expenses",
  "#/payhist", "#/payelements", "#/books", "#/taxreturns", "#/loanask",
  "#/reports/summary", "#/reports/departments", "#/reports/variance",
  "#/me/payslips", "#/setup/parallel", "#/people/comp-plan"];

describe("support seat: pay and money are refused by URL", () => {
  it("refuses every pay and money route for a seat with all scopes", () => {
    const v = viewer([seat()]);
    for (const h of PAY_HASHES) expect(mayOpen(v, at(h)), h).toBe(false);
    for (const s of MONEY_SECTIONS) {
      expect(mayOpen(v, { section: s } as AreaRoute), s).toBe(false);
    }
  });
  it("names pay as the reason, whatever the seat holds", () => {
    for (const h of ["#/pay-run", "#/payments", "#/ledger/journals"]) {
      expect(supportPathDecision({ seatId: "sup-1", seats: [seat()],
        path: at(h), now: NOW }).reason, h).toBe("PAY_NEVER");
    }
  });
  it("refuses a pay report by its route, not the pay reason", () => {
    // Not a pay word or money section, so the map refuses it (shut).
    expect(supportPathDecision({ seatId: "sup-1", seats: [seat()],
      path: at("#/reports/summary"), now: NOW }).reason)
      .toBe("ROUTE_NOT_OPEN");
  });
});

describe("support seat: routes outside the map are refused", () => {
  it("refuses routes the map does not list, with every scope", () => {
    const v = viewer([seat()]);
    for (const h of ["#/home", "#/people", "#/time", "#/requests", "#/me",
      "#/setup", "#/reports/summary", "#/reports/audit/extra",
      "#/helpdesk/articles", "#/setup/security-review"]) {
      expect(mayOpen(v, at(h)), h).toBe(false);
    }
  });
});

describe("support seat: a mapped route needs its scope", () => {
  it("refuses a mapped route when the seat lacks its scope", () => {
    const v = viewer([seat({ scopes: ["reports-read"] })]);
    expect(mayOpen(v, at("#/helpdesk/tickets"))).toBe(false);
    expect(mayOpen(v, at("#/setup/company"))).toBe(false);
    expect(mayOpen(v, at("#/helpdesk"))).toBe(false);
  });
});

describe("support seat: seat status and existence", () => {
  it("refuses a seat that has not started", () => {
    const v = viewer([seat({ fromMs: NOW + DAY, toMs: NOW + 2 * DAY })]);
    expect(mayOpen(v, at("#/reports/audit"))).toBe(false);
  });
  it("refuses an expired seat", () => {
    const v = viewer([seat({ fromMs: NOW - 2 * DAY, toMs: NOW })]);
    expect(mayOpen(v, at("#/reports/audit"))).toBe(false);
  });
  it("refuses a revoked seat", () => {
    const v = viewer([seat({ revokedAt: NOW - 1 })]);
    expect(mayOpen(v, at("#/reports/audit"))).toBe(false);
  });
  it("refuses a seat that is not in the granted list", () => {
    expect(mayOpen(viewer([seat()], "sup-404"), at("#/reports/audit")))
      .toBe(false);
    expect(mayOpen(viewer([]), at("#/reports/audit"))).toBe(false);
  });
  it("gives the reason the seat is refused", () => {
    const d = supportPathDecision({ seatId: "sup-1", seats: [seat({
      revokedAt: NOW - 1 })], path: at("#/reports/audit"), now: NOW });
    expect(d.reason).toBe("REVOKED");
  });
});

describe("support seat: an active seat with its scope opens its route", () => {
  it("opens the mapped routes for the right scope", () => {
    expect(mayOpen(viewer([seat()]), at("#/reports"))).toBe(true);
    expect(mayOpen(viewer([seat()]), at("#/reports/audit"))).toBe(true);
    expect(mayOpen(viewer([seat()]), at("#/helpdesk/tickets"))).toBe(true);
    expect(mayOpen(viewer([seat()]), at("#/setup/company"))).toBe(true);
  });
  it("opens the reports front for a seat with reports-read", () => {
    const v = viewer([seat({ scopes: ["reports-read"] })]);
    expect(mayOpen(v, at("#/reports"))).toBe(true);
  });
});

describe("support sign-in: the seat is read from the state", () => {
  const base = { role: "hr" as const, seatGrants: [] as const,
    readOnly: false };
  it("reads the seat id from a support sign-in word", () => {
    expect(supportIdOf("support:sup-1")).toBe("sup-1");
    expect(supportIdOf("support:")).toBeNull();
    expect(supportIdOf("hr")).toBeNull();
    expect(supportIdOf(null)).toBeNull();
  });
  it("refuses a support sign-in when the demo clock is not known", () => {
    const s = { ...base, supportId: "sup-1", supportSeats: [seat()] };
    expect(mayOpen(seatOf(s), at("#/reports/audit"))).toBe(false);
  });
  it("refuses a support sign-in with no seats in the store", () => {
    const s = { ...base, supportId: "sup-1", supportNow: NOW };
    expect(supportViewerOf(s)?.seats).toEqual([]);
    expect(mayOpen(seatOf(s), at("#/reports/audit"))).toBe(false);
  });
  it("opens the mapped route for an active seat, never pay", () => {
    const s = { ...base, supportId: "sup-1", supportSeats: [seat()],
      supportNow: NOW };
    const seatV: Seat = seatOf(s);
    expect(mayOpen(seatV, at("#/reports"))).toBe(true);
    expect(mayOpen(seatV, at("#/pay-run"))).toBe(false);
    expect(mayOpen(seatV, at("#/payments"))).toBe(false);
  });
  it("leaves an ordinary signed-in state with no support viewer", () => {
    expect(seatOf(base).support).toBeUndefined();
  });
});

describe("support seat: a switched-off feature opens nothing", () => {
  const MAPPED: AreaRoute = { section: "reports", rest: ["audit"] };
  it("refuses a mapped route for an active seat while the switch is off",
    () => {
      mirrorFeatures({ ...FEATURE_OFF, "support-access": false });
      expect(mayOpen(viewer([seat()]), MAPPED)).toBe(false);
      expect(mayOpen(viewer([seat()]), at("#/helpdesk/tickets")))
        .toBe(false);
    });
  it("opens the same route once the switch is on", () => {
    mirrorFeatures({ ...FEATURE_OFF, "support-access": true });
    expect(mayOpen(viewer([seat()]), MAPPED)).toBe(true);
  });
});
