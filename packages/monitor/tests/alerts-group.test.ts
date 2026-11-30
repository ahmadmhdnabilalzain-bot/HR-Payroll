import { describe, expect, it } from "vitest";
import {
  evaluateAlerts,
  rulesProblem,
  type AlertRule,
} from "../src/alerts";
import { groupReports } from "../src/group";
import type { ErrorReport } from "../src/report";
import { percentText, uptimeSummary } from "../src/uptime";

const rep = (fp: string, at: string, seat = "hr", count = 1,
  route = "/pay"): ErrorReport => ({ fingerprint: fp.padEnd(16, "0"),
  message: "Cannot load", route, release: "demo", tenant: "zarqan",
  userHash: seat.padEnd(16, "a").slice(0, 16).replace(/[^a-f]/g, "a"),
  seat, at: `2026-11-30T${at}:00.000Z`, count });

describe("groupReports", () => {
  it("groups by fingerprint with first, last, count, seats, routes",
    () => {
      const g = groupReports([rep("a", "08:00", "hr", 2),
        rep("b", "09:00"), rep("a", "10:00", "it", 3, "/people/:id")]);
      expect(g.map((x) => x.fingerprint[0])).toEqual(["a", "b"]);
      expect(g[0]).toMatchObject({ firstSeen: "2026-11-30T08:00:00.000Z",
        lastSeen: "2026-11-30T10:00:00.000Z", count: 5, reports: 2,
        seats: ["hr", "it"], routes: ["/pay", "/people/:id"] });
    });
});

const T: AlertRule = { id: "t", name: "Three in ten", kind: "threshold",
  count: 3, minutes: 10, notify: { kind: "seat", id: "it" },
  enabled: true };
const N: AlertRule = { id: "n", name: "New", kind: "new",
  notify: { kind: "role", id: "it" }, enabled: true };

const occ = (fp: string, hm: string, count = 1) => ({ fingerprint: fp,
  at: `2026-11-30T${hm}:00.000Z`, count });

describe("evaluateAlerts", () => {
  it("a new fingerprint fires the new rule once", () => {
    expect(evaluateAlerts([N], [], occ("a", "08:00")).map((f) => f.ruleId))
      .toEqual(["n"]);
    expect(evaluateAlerts([N], [occ("a", "07:00")], occ("a", "08:00")))
      .toEqual([]);
  });

  it("a threshold fires on the report that crosses it, in the window",
    () => {
      const h = [occ("a", "08:00"), occ("a", "08:05")];
      expect(evaluateAlerts([T], h, occ("a", "08:09"))[0]).toMatchObject(
        { reason: "threshold", total: 3 });
      // Already over: no second alert.
      expect(evaluateAlerts([T], [occ("a", "08:01"), occ("a", "08:05"),
        occ("a", "08:09")], occ("a", "08:10"))).toEqual([]);
      // Outside the window: the 08:00 one no longer counts.
      expect(evaluateAlerts([T], h, occ("a", "08:11"))).toEqual([]);
      // Another fingerprint never counts.
      expect(evaluateAlerts([T], h, occ("b", "08:09"))).toEqual([]);
    });

  it("a report's own count can cross the threshold", () => {
    expect(evaluateAlerts([T], [], occ("a", "08:00", 5))[0]?.total)
      .toBe(5);
  });

  it("a disabled rule never fires", () => {
    expect(evaluateAlerts([{ ...N, enabled: false }], [],
      occ("a", "08:00"))).toEqual([]);
  });

  it("rulesProblem refuses duplicates, blank names and bad numbers", () => {
    expect(rulesProblem([T, N])).toBeNull();
    expect(rulesProblem([T, T])).toBe("duplicate-id");
    expect(rulesProblem([{ ...N, name: " " }])).toBe("name");
    expect(rulesProblem([{ ...T, minutes: 0 }])).toBe("threshold");
  });
});

describe("uptimeSummary", () => {
  const c = (hm: string, ok: boolean) => ({ at: `2026-11-30T${hm}:00Z`,
    target: "readyz" as const, ok });

  it("status, share up and down periods", () => {
    const s = uptimeSummary([c("08:00", true), c("08:01", false),
      c("08:02", false), c("08:03", true), c("08:04", false)]);
    expect(s.status).toBe("down");
    expect(s.upPercent).toBe("40.0");
    expect(s.incidents).toEqual([
      { from: "2026-11-30T08:04:00Z", to: null, checks: 1 },
      { from: "2026-11-30T08:01:00Z", to: "2026-11-30T08:03:00Z",
        checks: 2 }]);
    expect(s.history[0]?.at).toBe("2026-11-30T08:04:00Z");
  });

  it("no checks is unknown", () => {
    expect(uptimeSummary([])).toMatchObject({ status: "unknown",
      upPercent: "", lastCheck: null });
    expect(percentText(199, 200)).toBe("99.5");
  });
});
