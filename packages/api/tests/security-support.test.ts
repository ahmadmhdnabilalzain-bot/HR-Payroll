import { describe, expect, it } from "vitest";
import {
  SupportScope,
  SupportSeatGrant,
  type SupportAccessLogEntry,
  type SupportSeat,
} from "@payroll/contract";
import {
  grantSeat,
  mayOpen,
  recordAccess,
  revokeSeat,
  statusOf,
  type SeatRequest,
} from "../src/security/support-seat";
import { isPayRoute, supportMayOpen } from "../src/security/support-guard";

const DAY = 24 * 60 * 60 * 1000;
const FROM = Date.parse("2026-12-01T00:00:00+04:00");
const TO = Date.parse("2026-12-08T00:00:00+04:00");

function request(over: Partial<SeatRequest> = {}): SeatRequest {
  return { id: "sup-1", grantedBy: "HR manager",
    scopes: ["reports-read"], fromIso: "2026-12-01T00:00:00+04:00",
    supportName: "Demo Support", supportEmail: "support.demo@example.com",
    toIso: "2026-12-08T00:00:00+04:00", reason: "Fix a payslip export",
    ...over };
}

function seatAt(over: Partial<SupportSeat> = {}): SupportSeat {
  return { id: "sup-1", scopes: ["reports-read"], fromMs: FROM, toMs: TO,
    supportName: "Demo Support", supportEmail: "support.demo@example.com",
    grantedBy: "HR manager", revokedAt: null, status: "scheduled", ...over };
}

function problemOf(req: SeatRequest, now = FROM): string {
  const r = grantSeat(req, now);
  return r.ok ? "none" : r.problem;
}

describe("grant validation", () => {
  it("grants a sound seat and gives it the status on the day", () => {
    const r = grantSeat(request(), FROM);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.seat.fromMs).toBe(FROM);
      expect(r.seat.toMs).toBe(TO);
      expect(r.seat.status).toBe("active");
      expect(r.seat.revokedAt).toBeNull();
    }
  });

  it("refuses an end that is not after the start", () => {
    expect(problemOf(request({ toIso: "2026-12-01T00:00:00+04:00" })))
      .toBe("WINDOW_NOT_FORWARD");
    expect(problemOf(request({ toIso: "2026-11-30T00:00:00+04:00" })))
      .toBe("WINDOW_NOT_FORWARD");
  });

  it("allows exactly 30 days and refuses 30 days plus one ms", () => {
    const edge = request({ toIso: "2026-12-31T00:00:00+04:00" });
    expect(problemOf(edge)).toBe("none");
    const over = request({ toIso: "2026-12-31T00:00:00.001+04:00" });
    expect(problemOf(over)).toBe("WINDOW_TOO_LONG");
  });

  it("refuses a time that cannot be read", () => {
    expect(problemOf(request({ fromIso: "not a time" })))
      .toBe("TIME_NOT_READABLE");
  });

  it("refuses an empty scope list and more than three scopes", () => {
    expect(problemOf(request({ scopes: [] }))).toBe("NO_SCOPE");
    expect(problemOf(request({ scopes: ["reports-read", "helpdesk-read",
      "setup-read", "reports-read"] }))).toBe("TOO_MANY_SCOPES");
  });

  it("refuses a repeated scope and an unknown scope", () => {
    expect(problemOf(request({ scopes: ["reports-read", "reports-read"] })))
      .toBe("SCOPE_REPEATED");
    expect(problemOf(request({ scopes: ["bank-read"] })))
      .toBe("SCOPE_UNKNOWN");
  });

  it("refuses pay as a scope, whatever the spelling", () => {
    expect(problemOf(request({ scopes: ["pay"] })))
      .toBe("PAY_NOT_GRANTABLE");
    expect(problemOf(request({ scopes: ["Pay-read"] })))
      .toBe("PAY_NOT_GRANTABLE");
    expect(problemOf(request({ scopes: ["reports-read", "pay"] })))
      .toBe("PAY_NOT_GRANTABLE");
  });

  it("refuses a blank reason and a reason over 200 characters", () => {
    expect(problemOf(request({ reason: "   " }))).toBe("REASON_REQUIRED");
    expect(problemOf(request({ reason: "x".repeat(201) })))
      .toBe("REASON_REQUIRED");
    expect(problemOf(request({ reason: "x".repeat(200) }))).toBe("none");
  });

  it("refuses a blank id or granting person", () => {
    expect(problemOf(request({ id: " " }))).toBe("ID_REQUIRED");
    expect(problemOf(request({ grantedBy: "" }))).toBe("ID_REQUIRED");
  });

  it("gives a seat that starts later the scheduled status", () => {
    const r = grantSeat(request({ fromIso: "2026-12-05T00:00:00+04:00" }),
      FROM);
    expect(r.ok && r.seat.status).toBe("scheduled");
  });

  it("validates the same rules in the contract schema", () => {
    const ok = SupportSeatGrant.safeParse({ scopes: ["setup-read"],
      fromIso: "2026-12-01T00:00:00+04:00",
      toIso: "2026-12-02T00:00:00+04:00", reason: "Setup check",
      supportName: "Demo Support", supportEmail: "support.demo@example.com" });
    expect(SupportSeatGrant.safeParse({ scopes: ["setup-read"],
      fromIso: "2026-12-01T00:00:00+04:00",
      toIso: "2026-12-02T00:00:00+04:00", reason: "Setup check",
      supportName: "Demo Support", supportEmail: "not-an-email" }).success)
      .toBe(false);
    expect(ok.success).toBe(true);
    const longWindow = SupportSeatGrant.safeParse({ scopes: ["setup-read"],
      fromIso: "2026-12-01T00:00:00+04:00",
      toIso: "2027-02-01T00:00:00+04:00", reason: "Setup check" });
    expect(longWindow.success).toBe(false);
    const payScope = SupportSeatGrant.safeParse({ scopes: ["pay"],
      fromIso: "2026-12-01T00:00:00+04:00",
      toIso: "2026-12-02T00:00:00+04:00", reason: "Pay check" });
    expect(payScope.success).toBe(false);
  });
});

describe("scopes", () => {
  it("has no pay value in the scope enum", () => {
    expect(SupportScope.options).not.toContain("pay");
    expect(SupportScope.safeParse("pay").success).toBe(false);
    expect(SupportScope.options).toEqual(["reports-read", "helpdesk-read",
      "setup-read"]);
  });
});

describe("status and auto-expiry", () => {
  it("is scheduled before the start", () => {
    expect(statusOf({ fromMs: FROM, toMs: TO, revokedAt: null },
      FROM - 1)).toBe("scheduled");
  });

  it("is active from the start, inclusive", () => {
    expect(statusOf({ fromMs: FROM, toMs: TO, revokedAt: null }, FROM))
      .toBe("active");
  });

  it("is expired exactly at toMs, with no action", () => {
    const win = { fromMs: FROM, toMs: TO, revokedAt: null };
    expect(statusOf(win, TO - 1)).toBe("active");
    expect(statusOf(win, TO)).toBe("expired");
    expect(statusOf(win, TO + DAY)).toBe("expired");
  });

  it("is revoked when revoked, whatever the dates", () => {
    expect(statusOf({ fromMs: FROM, toMs: TO, revokedAt: FROM + 1 },
      FROM + 2)).toBe("revoked");
  });
});

describe("mayOpen", () => {
  it("is false before the seat starts", () => {
    expect(mayOpen(seatAt({ scopes: ["reports-read"] }),
      "reports-read", FROM - 1)).toBe(false);
  });

  it("is false once the seat has expired", () => {
    expect(mayOpen(seatAt(), "reports-read", TO)).toBe(false);
  });

  it("is true for a granted scope while active", () => {
    expect(mayOpen(seatAt(), "reports-read", FROM + DAY)).toBe(true);
  });

  it("is refused for a scope the seat does not hold", () => {
    expect(mayOpen(seatAt(), "helpdesk-read", FROM + DAY)).toBe(false);
  });

  it("is refused at once after a revoke, even inside the window", () => {
    const seat = seatAt({ status: "active" });
    const revoked = revokeSeat(seat, FROM + DAY);
    expect(mayOpen(revoked, "reports-read", FROM + DAY)).toBe(false);
    expect(mayOpen(revoked, "reports-read", FROM + DAY - 1)).toBe(false);
    expect(revoked.status).toBe("revoked");
  });

  it("keeps the first revoke time when revoked again", () => {
    const first = revokeSeat(seatAt(), FROM + 5);
    expect(revokeSeat(first, FROM + 9).revokedAt).toBe(FROM + 5);
  });
});

describe("access log", () => {
  const entry = (outcome: "opened" | "refused"): SupportAccessLogEntry => ({
    at: FROM, seatId: "sup-1", scope: "reports-read", route: "reports.x",
    outcome, reason: "OPENED" });

  it("appends opened and refused entries without editing earlier ones", () => {
    const first = [entry("opened")];
    const next = recordAccess(first, entry("refused"));
    expect(next).toHaveLength(2);
    expect(next[0]).toEqual(entry("opened"));
    expect(next[1]?.outcome).toBe("refused");
    expect(first).toHaveLength(1);
  });

  it("writes an opened entry when support opens a granted route", () => {
    const d = supportMayOpen([seatAt({ status: "active" })], "sup-1",
      "reports-read", "reports.audit", FROM + DAY, ROUTES);
    expect(d.allowed).toBe(true);
    expect(d.entry.outcome).toBe("opened");
    expect(d.entry.at).toBe(FROM + DAY);
    expect(d.reason).toBe("OPENED");
  });

  it("writes a refused entry with the reason for each refusal", () => {
    const d = supportMayOpen([seatAt()], "sup-1", "helpdesk-read",
      "helpdesk.tickets", FROM + DAY, ROUTES);
    expect(d.allowed).toBe(false);
    expect(d.entry.outcome).toBe("refused");
    expect(d.reason).toBe("SCOPE_NOT_GRANTED");
  });
});

const ROUTES = {
  "reports.audit": "reports-read",
  "helpdesk.tickets": "helpdesk-read",
} as const;

describe("support guard", () => {
  const live = seatAt({ status: "active" });

  it("refuses an unknown seat id", () => {
    const d = supportMayOpen([live], "nope", "reports-read",
      "reports.audit", FROM + DAY, ROUTES);
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("NO_SEAT");
  });

  it("refuses a scheduled seat and says it has not started", () => {
    const d = supportMayOpen([live], "sup-1", "reports-read",
      "reports.audit", FROM - DAY, ROUTES);
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("NOT_STARTED");
  });

  it("refuses an expired seat with a clear message", () => {
    const d = supportMayOpen([live], "sup-1", "reports-read",
      "reports.audit", TO, ROUTES);
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("EXPIRED");
  });

  it("refuses a revoked seat with a clear message", () => {
    const d = supportMayOpen([revokeSeat(live, FROM + DAY)], "sup-1",
      "reports-read", "reports.audit", FROM + DAY, ROUTES);
    expect(d.reason).toBe("REVOKED");
  });

  it("has no pay code path: a pay route is refused as PAY_NEVER", () => {
    expect(supportMayOpen([live], "sup-1", "reports-read", "pay",
      FROM + DAY, ROUTES).reason).toBe("PAY_NEVER");
  });

  it("refuses a pay route when the seat holds every other scope", () => {
    const everything = seatAt({ status: "active", scopes: ["reports-read",
      "helpdesk-read", "setup-read"] });
    for (const route of ["pay", "pay.run", "payslip.view", "reports.pay",
      "Pay.Run", "setup.pay-rules", "entities.payments"]) {
      const d = supportMayOpen([everything], "sup-1", "reports-read",
        route, FROM + DAY, ROUTES);
      expect(d.allowed).toBe(false);
      expect(d.reason).toBe("PAY_NEVER");
      expect(d.entry.outcome).toBe("refused");
    }
    expect(isPayRoute("reports.audit")).toBe(false);
    expect(isPayRoute("pay.run")).toBe(true);
  });

  it("catches camel-case pay ids such as getPayRun and listPayslips", () => {
    expect(isPayRoute("getPayRun")).toBe(true);
    expect(isPayRoute("listPayslips")).toBe(true);
    expect(isPayRoute("getPayslip")).toBe(true);
    expect(isPayRoute("listHelpdeskTickets")).toBe(false);
  });
  it("treats pay as whole words, so display is not pay", () => {
    expect(isPayRoute("display.summary")).toBe(false);
    expect(isPayRoute("setup-pay-rules")).toBe(true);
    expect(isPayRoute("Reports.PAY")).toBe(true);
  });

  it("refuses a route that is not on the map, with the scope held", () => {
    const d = supportMayOpen([live], "sup-1", "reports-read",
      "reports.unlisted", FROM + DAY, ROUTES);
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("ROUTE_NOT_OPEN");
    expect(d.entry.outcome).toBe("refused");
  });

  it("refuses a route under a scope other than the one asked", () => {
    const both = seatAt({ status: "active", scopes: ["reports-read",
      "helpdesk-read"] });
    const d = supportMayOpen([both], "sup-1", "helpdesk-read",
      "reports.audit", FROM + DAY, ROUTES);
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("SCOPE_NOT_GRANTED");
  });

  it("never opens a route inherited from the object prototype", () => {
    const d = supportMayOpen([live], "sup-1", "reports-read",
      "constructor", FROM + DAY, ROUTES);
    expect(d.allowed).toBe(false);
    expect(d.reason).toBe("ROUTE_NOT_OPEN");
  });
});
