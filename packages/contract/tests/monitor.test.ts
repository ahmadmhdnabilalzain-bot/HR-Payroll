import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  AlertRulesPut,
  ERROR_STATUS,
  ErrorReportCreate,
  EXAMPLES,
  MONITOR_ROUTES,
  ROUTES,
} from "../src/index";

/**
 * The error report contract (24al, 24cy). The table entries are pinned
 * here on purpose: adding or changing a monitoring route is a decision.
 */
describe("MONITOR_ROUTES", () => {
  it("are the six named routes, all in ROUTES", () => {
    expect(MONITOR_ROUTES.map((r) => `${r.id} ${r.method} ${r.path}`))
      .toEqual([
        "reportError POST /v1/monitor/errors",
        "listErrorGroups GET /v1/monitor/errors",
        "getErrorGroup GET /v1/monitor/errors/{fingerprint}",
        "getAlertRules GET /v1/monitor/alert-rules",
        "putAlertRules PUT /v1/monitor/alert-rules",
        "getUptime GET /v1/monitor/uptime",
      ]);
    for (const r of MONITOR_ROUTES) expect(ROUTES).toContain(r);
  });

  it("only the IT seat reads; everyone signed in may report", () => {
    for (const r of MONITOR_ROUTES) {
      expect(r.auth, r.id).toBe("tenant");
      if (r.id === "reportError") {
        expect([...r.roles].sort()).toEqual(["employee", "hr", "it",
          "manager", "owner"]);
      } else expect(r.roles, r.id).toEqual(["it"]);
    }
    expect(MONITOR_ROUTES.find((r) => r.id === "putAlertRules")?.mfa)
      .toBe(true);
  });

  it("refusals have stable codes", () => {
    expect(ERROR_STATUS.MONITOR_REPORT_HAS_DATA).toBe(422);
    expect(ERROR_STATUS.MONITOR_RULES_INVALID).toBe(422);
    expect(ERROR_STATUS.MONITOR_RULES_CHANGED).toBe(409);
  });
});

describe("ErrorReportCreate", () => {
  const ok = EXAMPLES.ErrorReportCreate as Record<string, unknown>;

  it("the example parses and unknown fields are refused", () => {
    expect(ErrorReportCreate.safeParse(ok).success).toBe(true);
    expect(ErrorReportCreate.safeParse({ ...ok, email: "a@b.example" })
      .success).toBe(false);
    expect(ErrorReportCreate.safeParse({ ...ok, userId: "u-1" })
      .success).toBe(false);
  });

  it("the user is a 16 hex hash, never an id or an email (property)",
    () => {
      fc.assert(fc.property(fc.string({ minLength: 1, maxLength: 40 }),
        (s) => {
          const r = ErrorReportCreate.safeParse({ ...ok, userHash: s });
          expect(r.success).toBe(/^[0-9a-f]{16}$/.test(s));
        }));
    });

  it("a route with a value in it is refused (property)", () => {
    const value = fc.oneof(fc.emailAddress(),
      fc.stringMatching(/^\+9715\d{8}$/),
      fc.stringMatching(/^784-\d{4}-\d{7}-\d$/),
      fc.stringMatching(/^AE\d{21}$/),
      fc.stringMatching(/^[a-z]{3,8}-[a-z]{3,8}$/),
      fc.stringMatching(/^\d{3,6}\.\d{2}$/));
    fc.assert(fc.property(value, (v) => {
      expect(ErrorReportCreate.safeParse({ ...ok,
        route: `/people/${v}` }).success).toBe(false);
    }), { numRuns: 200 });
  });

  it("alert rules: a threshold needs whole numbers in range", () => {
    const base = { id: "b", name: "Burst", notify: { kind: "seat",
      id: "it" }, enabled: true, kind: "threshold" };
    const put = (r: object) => AlertRulesPut.safeParse(
      { expectedVersion: 0, rules: [r] }).success;
    expect(put({ ...base, count: 5, minutes: 10 })).toBe(true);
    expect(put({ ...base, count: 0, minutes: 10 })).toBe(false);
    expect(put({ ...base, count: 5, minutes: 2000 })).toBe(false);
    expect(put({ ...base, count: 5 })).toBe(false);
  });
});
