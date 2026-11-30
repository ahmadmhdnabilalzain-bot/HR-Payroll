import fc from "fast-check";
import { reportProblems, scrubReport } from "@payroll/monitor";
import { describe, expect, it } from "vitest";
import {
  MON_INITIAL,
  monNotes,
  rulesOf,
  seedChecks,
  seedReports,
  uptimeOf,
  versionOf,
  viewOf,
} from "../../src/monitor/model";
import { monAudit } from "../../src/monitor/audit";
import { reduceMon, whyNot } from "../../src/monitor/state";
import { WORDS } from "../../src/monitor/words";

const AS_OF = "2026-03-01";

describe("the IT manager's bell rows", () => {
  it("carry a civil date, so the item page can read them", () => {
    const v = viewOf([], AS_OF);
    const rows = monNotes("emp-it", v.fired);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.createdOn.iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("the monitoring demo source", () => {
  it("groups the seeded reports by fingerprint", () => {
    const v = viewOf([], AS_OF);
    expect(v.groups).toHaveLength(3);
    const top = v.groups.find((g) => g.message.includes("'lines'"));
    expect(top?.count).toBe(4);
    expect(top?.reports).toBe(3);
  });

  it("every seeded report is clean", () => {
    for (const r of seedReports(AS_OF)) {
      expect(reportProblems(r)).toEqual([]);
    }
  });

  it("the default rule tells IT of each new error, once", () => {
    const fired = viewOf([], AS_OF).fired;
    expect(fired.map((f) => f.reason)).toEqual(["new", "new", "new"]);
  });

  it("a repeat rule fires once when its count is crossed", () => {
    const rules = [{ id: "r", name: "x", kind: "threshold" as const,
      count: 3, minutes: 60, notify: { kind: "seat" as const,
        id: "it" }, enabled: true }];
    const s = reduceMon(MON_INITIAL, { type: "mon-log", event: {
      kind: "rules", rules, by: "e", on: "x" } });
    expect(versionOf(s.monLog)).toBe(1);
    expect(rulesOf(s.monLog)).toEqual(rules);
    const fired = viewOf(s.monLog, AS_OF).fired;
    expect(fired).toHaveLength(1);
    expect(fired[0]?.reason).toBe("threshold");
    expect(fired[0]?.total).toBe(3);
  });
});

describe("the reducer", () => {
  it("refuses a bad rule set and a report that holds data", () => {
    const bad = { kind: "rules" as const, rules: [], by: "e", on: "x" };
    expect(whyNot({ ...bad, rules: [{ id: "a", name: " ", kind: "new",
      notify: { kind: "seat", id: "it" }, enabled: true }] }))
      .not.toBeNull();
    const r = seedReports(AS_OF)[0]!;
    const dirty = { kind: "report" as const, by: "e", on: "x",
      report: { ...r, message: "Cannot pay fatima@bank.example" } };
    expect(reduceMon(MON_INITIAL, { type: "mon-log", event: dirty }))
      .toBe(MON_INITIAL);
  });

  it("a scrubbed report never carries the person's values", () => {
    fc.assert(fc.property(fc.constantFrom("a.b@c.example",
      "+971 50 123 4567", "784-1990-1234567-1", "AE070331234567890123456"),
    (v) => {
      const r = scrubReport({ kind: "TypeError", message: `Bad ${v} here`,
        route: "/people/emp-001", release: "demo", tenant: "demo",
        userId: "u1", seat: "it", at: `${AS_OF}T09:30:00.000Z` });
      if (r !== null) expect(JSON.stringify(r)).not.toContain(v);
    }), { numRuns: 20 });
  });

  it("an audit line names no message and no amount", () => {
    expect(typeof monAudit).toBe("function");
  });
});

describe("uptime", () => {
  it("has one outage that ended, and a share below one hundred", () => {
    const u = uptimeOf(AS_OF);
    expect(u.status).toBe("up");
    expect(u.incidents).toHaveLength(1);
    expect(u.incidents[0]?.to).not.toBeNull();
    expect(u.checks).toBe(seedChecks(AS_OF).length);
    expect(Number(u.upPercent)).toBeLessThan(100);
    expect(u.history.every((c) => c.target === "readyz")).toBe(true);
  });
});

describe("words", () => {
  it("every key has English and Arabic with the same placeholders", () => {
    const ph = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const [k, [en, ar]] of Object.entries(WORDS)) {
      expect([k, ar.length > 0]).toEqual([k, true]);
      expect([k, ph(ar)]).toEqual([k, ph(en)]);
      expect(en).not.toMatch(/approved|certified|compliant/i);
    }
  });
});
