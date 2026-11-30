import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor, requestRows, type RequestRow }
  from "../../src/demo/time-off";
import {
  DEFAULT_MIN_PERCENT,
  coverOn,
  daysBetween,
  needAtWork,
  shiftMonth,
  shortDays,
  teamOf,
} from "../../src/ux/flow/coverage";
import { coverExplain, signExplain } from "../../src/ux/flow/explain";
import { SAMPLE_KINDS, SAMPLE_ROWS, SAMPLE_SCREEN, type SampleKind }
  from "../../src/ux/flow/sample";
import { AR, EN, sayIn } from "../../src/ux/flow/words";
import { fils } from "@payroll/engine";

/**
 * U24 flow helpers: team cover on the leave day picker, the sample-data
 * switch for empty screens (reversible, audited, default story intact)
 * and the explain workings, with Arabic parity for every word.
 */
const d = buildDemoData();
const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr" });
const go = (s: DemoState, a: unknown): DemoState => reduce(s, a as Action);
const by = personFor(d, "hr");
const on = d.people.asOf;

const off = (id: string, a: string, z: string,
  state: RequestRow["state"] = "booked"): RequestRow =>
  ({ id: `x-${id}-${a}`, employeeId: id, startDate: a, endDate: z, state,
    approverId: "", approvalId: null, decidedOn: null, leaveTypeId:
    "lt-annual", reason: { en: "", ar: "" }, note: "", isNew: false } as
    unknown as RequestRow);

describe("team cover", () => {
  const me = personFor(d, "employee");
  const team = teamOf(d, me);
  it("the team includes the person and shares one approver", () => {
    expect(team).toContain(me);
    expect(team.length).toBeGreaterThan(1);
  });
  it("half the team, rounded up, must be at work", () => {
    expect(DEFAULT_MIN_PERCENT).toBe(50);
    expect(needAtWork(6)).toBe(3);
    expect(needAtWork(5)).toBe(3);
    expect(needAtWork(1)).toBe(1);
  });
  it("a day is short when too few would be at work", () => {
    const six = ["a", "b", "c", "d", "e", "me"];
    const day = "2026-12-08";
    const rows = [off("a", day, day), off("b", day, day, "waiting"),
      off("c", day, day)];
    const c = coverOn({ rows, team: six, me: "me", iso: day, rest: false });
    expect(c.off).toBe(3);
    // 6 - 3 off - me = 2 at work, 3 needed: short.
    expect(c.state).toBe("short");
    const ok = coverOn({ rows: rows.slice(0, 2), team: six, me: "me",
      iso: day, rest: false });
    expect(ok).toMatchObject({ off: 2, state: "ok" });
  });
  it("counts people once, ignores outsiders, you and other days", () => {
    const day = "2026-12-08";
    const rows = [off("a", day, day), off("a", "2026-12-01", "2026-12-20"),
      off("zz", day, day), off("me", day, day),
      off("b", "2026-12-09", "2026-12-09"),
      off("c", day, day, "declined")];
    const c = coverOn({ rows, team: ["a", "b", "c", "me"], me: "me",
      iso: day, rest: false });
    expect(c.off).toBe(1);
  });
  it("a rest day is a day off and never short", () => {
    const c = coverOn({ rows: [], team: ["a", "me"], me: "me",
      iso: "2026-12-05", rest: true });
    expect(c.state).toBe("rest");
  });
  it("reads the demo's own leave data", () => {
    const rows = requestRows(d, INITIAL);
    expect(rows.length).toBeGreaterThan(0);
    const some = rows.find((r) => r.state === "booked");
    if (some !== undefined) {
      const t = teamOf(d, some.employeeId);
      const other = t.find((x) => x !== some.employeeId) ?? "none";
      const c = coverOn({ rows, team: t, me: other, iso: some.startDate,
        rest: false });
      expect(c.off).toBeGreaterThanOrEqual(1);
    }
  });
  it("date helpers", () => {
    expect(daysBetween("2026-12-30", "2027-01-02"))
      .toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(shortDays([{ iso: "a", off: 1, team: 2, state: "short" },
      { iso: "b", off: 0, team: 2, state: "ok" }])).toBe(1);
  });
  it("the explain drawer says it is a default, with no names", () => {
    const e = coverExplain({ team: 6, shortDays: 2, subject: "Team",
      say: sayIn("en") });
    expect(contractProblems(e)).toEqual([]);
    expect(e.rules[0]?.status).toBe("convention");
    expect(e.summary).toContain("50%");
    expect(JSON.stringify(e)).not.toMatch(/emp-\d/);
  });
});

describe("sample data", () => {
  it("loads and removes, once each, and is reversible", () => {
    const a = go(asHr(), { type: "flow-sample-load", kind: "drafts", by, on });
    expect(a.uxflow.sample).toEqual(["drafts"]);
    expect(go(a, { type: "flow-sample-load", kind: "drafts", by, on })
      .uxflow.sample).toEqual(["drafts"]);
    const b = go(a, { type: "flow-sample-load", kind: "gigs", by, on });
    expect(b.uxflow.sample).toEqual(["drafts", "gigs"]);
    const c = go(b, { type: "flow-sample-remove", kind: "drafts", by, on });
    expect(c.uxflow.sample).toEqual(["gigs"]);
    expect(go(c, { type: "flow-sample-remove", kind: "links", by, on })
      .uxflow.sample).toEqual(["gigs"]);
  });
  it("starts empty and touches nothing else", () => {
    expect(INITIAL.uxflow.sample).toEqual([]);
    const a = go(asHr(), { type: "flow-sample-load", kind: "links", by, on });
    const { uxflow: _x, ...rest } = a;
    const { uxflow: _y, ...base } = asHr();
    expect(rest).toEqual(base);
  });
  it("a read-only session cannot load", () => {
    const s = { ...asHr(), readOnly: true };
    expect(go(s, { type: "flow-sample-load", kind: "drafts", by, on }))
      .toBe(s);
  });
  it("each change writes one audit line, a no-op writes none", () => {
    const load = { type: "flow-sample-load", kind: "gigs", by, on };
    const e = auditFor(load as Action, asHr(), d)!;
    expect(e.action).toBe("setup.sample-data-loaded");
    expect(e.summary).toContain("Gigs");
    const s = go(asHr(), load);
    expect(auditFor(load as Action, s, d)).toBeNull();
    const rm = { type: "flow-sample-remove", kind: "gigs", by, on };
    expect(auditFor(rm as Action, s, d)!.action)
      .toBe("setup.sample-data-removed");
    expect(auditFor(rm as Action, asHr(), d)).toBeNull();
  });
  it("every sample row is fictional and says so", () => {
    for (const k of SAMPLE_KINDS) {
      for (const [t, bd] of SAMPLE_ROWS[k]) {
        expect(EN[t as keyof typeof EN]).toBeTruthy();
        expect(EN[bd as keyof typeof EN]).toBeTruthy();
        expect(AR[t as keyof typeof AR]).toBeTruthy();
      }
      expect(EN[SAMPLE_SCREEN[k as SampleKind] as keyof typeof EN])
        .toBeTruthy();
    }
    expect(EN["sample.tag"]).toBe("Sample");
  });
});

describe("sign-off sheet figure", () => {
  it("explains the amount on the request", () => {
    const e = signExplain({ id: "ap-1", title: "Claim", subject: "Claim",
      fils: fils(12_345n), say: sayIn("en") });
    expect(contractProblems(e)).toEqual([]);
  });
});

describe("the words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();
  it("Arabic has every key and the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
      expect(AR[k].trim(), k).not.toBe("");
    }
  });
  it("never says approved, and never claims compliance", () => {
    const all = [...Object.values(EN), ...Object.values(AR)].join(" ");
    expect(all).not.toMatch(/approved|compliant|certified/i);
  });
  it("short-staffed and sample are words, not colours", () => {
    expect(EN["pick.short"]).toBe("Short-staffed");
    expect(sayIn("ar")("pick.off", { n: 2, team: 5 })).toContain("2");
  });
});
