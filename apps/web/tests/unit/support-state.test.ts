import { describe, expect, it } from "vitest";
import {
  reduceSupport,
  SUPPORT_INITIAL,
  type SupportAction,
  type SupportSlice,
} from "../../src/setup/security/support-state";

const DAY = 86_400_000;
const FROM = Date.parse("2026-12-01T00:00:00+04:00");
const TO = Date.parse("2026-12-08T00:00:00+04:00");
const STAMP = { by: "HR manager", role: "HR", on: "2026-12-01" };
const VENDOR = { by: "Vendor support", role: "Vendor", on: "2026-12-01" };

const request = (over: Record<string, unknown> = {}): SupportAction => ({
  type: "support-grant",
  request: { scopes: ["reports-read"], fromIso: "2026-12-01T00:00:00+04:00",
    toIso: "2026-12-08T00:00:00+04:00", reason: "Export check", ...over },
  grantedBy: "HR manager", now: FROM, stamp: STAMP,
} as SupportAction);

const visit = (route: string, now: number, scope = "reports-read",
  seatId = "sup-1"): SupportAction => ({ type: "support-visit", seatId,
  scope, route, now, stamp: VENDOR } as SupportAction);

const run = (s: SupportSlice, ...acts: SupportAction[]): SupportSlice =>
  acts.reduce((x, a) => reduceSupport(x, a), s);

describe("support state: default", () => {
  it("starts with no seats, so support sees nothing", () => {
    expect(SUPPORT_INITIAL.seats).toEqual([]);
    expect(SUPPORT_INITIAL.visits).toEqual([]);
    expect(SUPPORT_INITIAL.audit).toEqual([]);
  });

  it("refuses any visit when no seat is granted", () => {
    const s = run(SUPPORT_INITIAL, visit("reports.audit", FROM + DAY));
    expect(s.visits).toHaveLength(1);
    expect(s.visits[0]?.reason).toBe("NO_SEAT");
    expect(s.audit[0]?.kind).toBe("refused");
  });
});

describe("support state: grant and revoke", () => {
  it("grants a seat, with a grant audit entry that keeps the reason", () => {
    const s = run(SUPPORT_INITIAL, request());
    expect(s.seats).toHaveLength(1);
    expect(s.seats[0]?.id).toBe("sup-1");
    expect(s.audit).toHaveLength(1);
    expect(s.audit[0]?.kind).toBe("grant");
    expect(s.audit[0]?.note).toBe("Export check");
    expect(s.audit[0]?.stamp).toEqual(STAMP);
  });

  it("gives every new seat and audit entry its own id", () => {
    const s = run(SUPPORT_INITIAL, request(), request());
    const ids = [...s.seats.map((x) => x.id), ...s.audit.map((x) => x.id)];
    expect(new Set(ids).size).toBe(ids.length);
    expect(s.seats.map((x) => x.id)).toEqual(["sup-1", "sup-3"]);
  });

  it("changes nothing for a grant the rules refuse", () => {
    const bad = request({ reason: "" });
    expect(run(SUPPORT_INITIAL, bad)).toBe(SUPPORT_INITIAL);
    expect(run(SUPPORT_INITIAL, request({ scopes: [] }))).toBe(
      SUPPORT_INITIAL);
  });

  it("revokes at once and writes a revoke audit entry", () => {
    const s = run(SUPPORT_INITIAL, request(), {
      type: "support-revoke", id: "sup-1", now: FROM + DAY, stamp: STAMP });
    expect(s.seats[0]?.revokedAt).toBe(FROM + DAY);
    expect(s.audit.at(-1)?.kind).toBe("revoke");
    const after = run(s, visit("reports.audit", FROM + DAY));
    expect(after.visits.at(-1)?.reason).toBe("REVOKED");
  });

  it("ignores a second revoke of the same seat", () => {
    const once = run(SUPPORT_INITIAL, request(), {
      type: "support-revoke", id: "sup-1", now: FROM + DAY, stamp: STAMP });
    const twice = reduceSupport(once, { type: "support-revoke", id: "sup-1",
      now: FROM + 2 * DAY, stamp: STAMP });
    expect(twice).toBe(once);
  });
});

describe("support state: visits and the log", () => {
  const granted = run(SUPPORT_INITIAL, request());

  it("opens a granted route inside the window and logs it", () => {
    const s = run(granted, visit("reports.audit", FROM + DAY));
    expect(s.visits.at(-1)?.outcome).toBe("opened");
    expect(s.audit.at(-1)?.kind).toBe("opened");
    expect(s.audit.at(-1)?.route).toBe("reports.audit");
  });

  it("refuses a route that is not on the map", () => {
    const s = run(granted, visit("reports.unlisted", FROM + DAY));
    expect(s.visits.at(-1)?.reason).toBe("ROUTE_NOT_OPEN");
    expect(s.audit.at(-1)?.kind).toBe("refused");
  });

  it("refuses a route whose scope the seat does not hold", () => {
    const s = run(granted, visit("helpdesk.tickets", FROM + DAY,
      "helpdesk-read"));
    expect(s.visits.at(-1)?.reason).toBe("SCOPE_NOT_GRANTED");
  });

  it("refuses a pay route even when every scope is granted", () => {
    const all = run(SUPPORT_INITIAL, request({ scopes: ["reports-read",
      "helpdesk-read", "setup-read"] }));
    const s = run(all, visit("pay.run", FROM + DAY));
    expect(s.visits.at(-1)?.outcome).toBe("refused");
    expect(s.visits.at(-1)?.reason).toBe("PAY_NEVER");
  });

  it("expires on its own at the end time, with no action", () => {
    const s = run(granted, visit("reports.audit", TO));
    expect(s.visits.at(-1)?.reason).toBe("EXPIRED");
  });

  it("refuses a visit before the seat starts", () => {
    const later = run(SUPPORT_INITIAL, request({
      fromIso: "2026-12-05T00:00:00+04:00" }));
    const s = run(later, visit("reports.audit", FROM));
    expect(s.visits.at(-1)?.reason).toBe("NOT_STARTED");
  });

  it("keeps the log append-only, oldest first", () => {
    const first = run(granted, visit("reports.audit", FROM + DAY));
    const second = run(first, visit("pay.run", FROM + 2 * DAY));
    expect(second.visits).toHaveLength(2);
    expect(second.visits[0]).toBe(first.visits[0]);
    expect(second.audit).toHaveLength(first.audit.length + 1);
  });
});
