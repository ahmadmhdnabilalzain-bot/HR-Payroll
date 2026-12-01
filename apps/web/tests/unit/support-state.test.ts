import { describe, expect, it } from "vitest";
import { FEATURE_OFF, type FeatureOn } from "../../src/feature-switch/mirror";
import {
  reduceSupportLog,
  reduceSupportSeats,
  SUPPORT_LOG_INITIAL,
  SUPPORT_SEATS_INITIAL,
  supportAudit,
  type SupportLogSlice,
  type SupportSeatsSlice,
  type SupportSeatAction,
  type SupportVisitAction,
} from "../../src/setup/security/support-state";

// The support feature is on in these tests (see the switched-off cases).
type Both = SupportSeatsSlice & SupportLogSlice & { featureOn?: FeatureOn };
type SupportAction = SupportSeatAction | SupportVisitAction;

const DAY = 86_400_000;
const FROM = Date.parse("2026-12-01T00:00:00+04:00");
const TO = Date.parse("2026-12-08T00:00:00+04:00");
const ON: FeatureOn = { ...FEATURE_OFF, "support-access": true };
const EMPTY: Both = { ...SUPPORT_SEATS_INITIAL, ...SUPPORT_LOG_INITIAL,
  featureOn: ON };

const request = (over: Record<string, unknown> = {}): SupportAction => ({
  type: "support-grant",
  request: { scopes: ["reports-read"], fromIso: "2026-12-01T00:00:00+04:00",
    toIso: "2026-12-08T00:00:00+04:00", reason: "Export check",
    supportName: "Demo Support Engineer",
    supportEmail: "support.demo@example.com", ...over },
  grantedBy: "HR manager", now: FROM,
} as SupportAction);

const visit = (route: string, now: number, scope = "reports-read",
  seatId = "sup-1"): SupportAction => ({ type: "support-visit", seatId,
  scope, route, now } as SupportAction);

const step = (s: Both, a: SupportAction): Both => a.type === "support-visit"
  ? reduceSupportLog(s, a) : reduceSupportSeats(s, a);

const run = (s: Both, ...acts: SupportAction[]): Both =>
  acts.reduce((x, a) => step(x, a), s);

/** The audit line the page would write for `a` against state `s`. */
const auditOf = (s: Both, a: SupportAction): string | undefined => {
  const ctx = { s, d: {} as never, who: "HR manager",
    make: (action: string, _area: string, _subject: object,
      summary: string) => ({ action, summary }) as never };
  return (supportAudit(a, ctx as never) as unknown as { action: string } | null)
    ?.action;
};

describe("support state: default", () => {
  it("starts with no seats, so support sees nothing", () => {
    expect(SUPPORT_SEATS_INITIAL.supportSeats).toEqual([]);
    expect(SUPPORT_LOG_INITIAL.supportLog).toEqual([]);
    expect(SUPPORT_SEATS_INITIAL.supportReasons).toEqual({});
  });

  it("refuses any visit when no seat is granted", () => {
    const visitAct = visit("reports.audit", FROM + DAY);
    const s = run(EMPTY, visitAct);
    expect(s.supportLog).toHaveLength(1);
    expect(s.supportLog[0]?.reason).toBe("NO_SEAT");
    expect(auditOf(EMPTY, visitAct)).toBe("access.support-refused");
  });
});

describe("support state: grant and revoke", () => {
  it("grants a seat, and keeps the reason given for it", () => {
    const s = run(EMPTY, request());
    expect(s.supportSeats).toHaveLength(1);
    expect(s.supportSeats[0]?.id).toBe("sup-1");
    expect(s.supportReasons["sup-1"]).toBe("Export check");
    expect(auditOf(EMPTY, request())).toBe("access.support-seat-granted");
  });

  it("gives every new seat its own id", () => {
    const s = run(EMPTY, request(), request());
    const ids = s.supportSeats.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(["sup-1", "sup-2"]);
  });

  it("changes nothing for a grant the rules refuse", () => {
    const bad = request({ reason: "" });
    expect(run(EMPTY, bad)).toBe(EMPTY);
    expect(run(EMPTY, request({ scopes: [] }))).toBe(EMPTY);
  });

  it("revokes at once and writes a revoke audit line", () => {
    const revoke: SupportAction = { type: "support-revoke", id: "sup-1",
      now: FROM + DAY };
    const s = run(EMPTY, request(), revoke);
    expect(s.supportSeats[0]?.revokedAt).toBe(FROM + DAY);
    expect(auditOf(run(EMPTY, request()), revoke))
      .toBe("access.support-seat-revoked");
    const after = run(s, visit("reports.audit", FROM + DAY));
    expect(after.supportLog.at(-1)?.reason).toBe("REVOKED");
  });

  it("ignores a second revoke of the same seat", () => {
    const once = run(EMPTY, request(), {
      type: "support-revoke", id: "sup-1", now: FROM + DAY });
    const twice = step(once, { type: "support-revoke", id: "sup-1",
      now: FROM + 2 * DAY });
    expect(twice).toBe(once);
  });
});

describe("support state: visits and the log", () => {
  const granted = run(EMPTY, request());

  it("opens a granted route inside the window and logs it", () => {
    const visitAct = visit("reports.audit", FROM + DAY);
    const s = run(granted, visitAct);
    expect(s.supportLog.at(-1)?.outcome).toBe("opened");
    expect(auditOf(granted, visitAct)).toBe("access.support-opened");
  });

  it("refuses a route that is not on the map", () => {
    const s = run(granted, visit("reports.unlisted", FROM + DAY));
    expect(s.supportLog.at(-1)?.reason).toBe("ROUTE_NOT_OPEN");
    expect(auditOf(granted, visit("reports.unlisted", FROM + DAY)))
      .toBe("access.support-refused");
  });

  it("refuses a route whose scope the seat does not hold", () => {
    const s = run(granted, visit("helpdesk.tickets", FROM + DAY,
      "helpdesk-read"));
    expect(s.supportLog.at(-1)?.reason).toBe("SCOPE_NOT_GRANTED");
  });

  it("refuses a pay route even when every scope is granted", () => {
    const all = run(EMPTY, request({ scopes: ["reports-read",
      "helpdesk-read", "setup-read"] }));
    const s = run(all, visit("pay.run", FROM + DAY));
    expect(s.supportLog.at(-1)?.outcome).toBe("refused");
    expect(s.supportLog.at(-1)?.reason).toBe("PAY_NEVER");
  });

  it("expires on its own at the end time, with no action", () => {
    const s = run(granted, visit("reports.audit", TO));
    expect(s.supportLog.at(-1)?.reason).toBe("EXPIRED");
  });

  it("refuses a visit before the seat starts", () => {
    const later = run(EMPTY, request({
      fromIso: "2026-12-05T00:00:00+04:00" }));
    const s = run(later, visit("reports.audit", FROM));
    expect(s.supportLog.at(-1)?.reason).toBe("NOT_STARTED");
  });

  it("keeps the log append-only, oldest first", () => {
    const first = run(granted, visit("reports.audit", FROM + DAY));
    const second = run(first, visit("pay.run", FROM + 2 * DAY));
    expect(second.supportLog).toHaveLength(2);
    expect(second.supportLog[0]).toBe(first.supportLog[0]);
    expect(second.supportSeats).toBe(first.supportSeats);
  });
});

describe("support state: the Feature switches setting gates it", () => {
  const OFF: Both = { ...EMPTY, featureOn: FEATURE_OFF };
  it("refuses a grant while the switch is off, so no seat exists", () => {
    const s = run(OFF, request());
    expect(s.supportSeats).toEqual([]);
  });
  it("refuses every visit while the switch is off, even on a seat", () => {
    const granted = run(EMPTY, request());
    const off = { ...granted, featureOn: FEATURE_OFF };
    const after = run(off, visit("reports.audit", FROM + DAY));
    expect(after.supportLog.at(-1)?.outcome).toBe("refused");
    expect(after.supportLog.at(-1)?.reason).toBe("NO_SEAT");
  });
  it("still lets IT or HR revoke an existing seat while it is off", () => {
    const granted = run(EMPTY, request());
    const off = { ...granted, featureOn: FEATURE_OFF };
    const revoked = run(off, { type: "support-revoke", id: "sup-1",
      now: FROM + DAY } as SupportAction);
    expect(revoked.supportSeats[0]?.revokedAt).toBe(FROM + DAY);
  });
});
