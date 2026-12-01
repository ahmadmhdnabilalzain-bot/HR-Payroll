import { beforeAll, describe, expect, it } from "vitest";
import { recordDraft } from "../../src/absence/actions";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import {
  expectedBack,
  longLeaves,
  notBack,
  statusOf,
} from "../../src/resume/model";
import { DEFAULT_MIN_DAYS, minDaysOf } from "../../src/resume/state";

/** The given steps as a list. The arguments are checked one by one, so
 * the checker never builds the Action union for an array literal. */
const list = (...xs: Action[]): Action[] => xs;

/**
 * Duty resumption after long leave (gap 15): long leave from the
 * company's number of calendar days, the expected day back, HR's record
 * of the return, a flag when a person is not back, an audit line each.
 */
const d = buildDemoData();
const TODAY = d.people.asOf;
const hr: DemoState = { ...INITIAL, role: "hr" };
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const policy = (minDays: number): Action => ({ type: "resume-policy",
  minDays, by: "x", on: TODAY });

beforeAll(async () => {
  await loadTimeSource();
}, 60000);

describe("the rules", () => {
  it("back on the first working day after the leave", () => {
    // 2026-10-16 is a Friday: back on Monday the 19th.
    expect(expectedBack("2026-10-16")).toBe("2026-10-19");
    expect(expectedBack("2026-10-14")).toBe("2026-10-15");
  });
  it("status: away, seen, not back, back", () => {
    const m = { key: "k", employeeId: "e", on: "2026-10-20", note: "",
      by: "x", role: "hr" as const, at: TODAY };
    expect(statusOf(TODAY, "2026-11-02", null, null)).toBe("away");
    expect(statusOf(TODAY, "2026-10-20", "2026-10-21", null)).toBe("seen");
    expect(statusOf(TODAY, "2026-10-20", null, null)).toBe("not-back");
    expect(statusOf(TODAY, "2026-10-20", null, m)).toBe("back");
  });
});

describe("the demo's leave", () => {
  it("default: 14 days, no long leave, no flag", () => {
    expect(minDaysOf(INITIAL)).toBe(DEFAULT_MIN_DAYS);
    expect(longLeaves(d, hr)).toEqual([]);
  });
  it("a lower setting finds the unpaid leave; attendance shows return",
    () => {
      const s = run(hr, policy(3));
      const rows = longLeaves(d, s);
      expect(rows.length).toBeGreaterThan(0);
      const unpaid = rows.find((r) => r.startDate === "2026-10-12")!;
      expect(unpaid.expectedOn).toBe("2026-10-15");
      expect(unpaid.status).toBe("seen");
      expect(unpaid.seenOn).toBe("2026-10-15");
      // A person who has left is never listed.
      expect(rows.some((r) => d.people.person(r.employeeId)?.status ===
        "left")).toBe(false);
    });
  it("HR records the return, and can take it back", () => {
    const s = run(hr, policy(3));
    const row = longLeaves(d, s).find((r) => r.startDate === "2026-10-12")!;
    const back = run(s, { type: "resume-confirm", key: row.key,
      employeeId: row.employeeId, on: "2026-10-15", note: " ok ",
      by: "x", role: "hr", at: TODAY });
    const after = longLeaves(d, back).find((r) => r.key === row.key)!;
    expect(after.status).toBe("back");
    expect(after.mark?.note).toBe("ok");
    const undone = run(back, { type: "resume-undo", key: row.key,
      by: "x", at: TODAY });
    expect(longLeaves(d, undone).find((r) => r.key === row.key)!.status)
      .toBe("seen");
  });
  it("a long absence with no attendance after it is flagged", () => {
    const s0 = run(hr, policy(3));
    const s = run(s0, { type: "absence-record", draft: recordDraft(d, s0,
      { employeeId: "emp-020", kind: "sick", startDate: "2026-10-22",
        endDate: "2026-10-26", reason: "Flu", fromNoShow: false }) });
    const rows = longLeaves(d, s);
    const sick = rows.find((r) => r.source === "absence")!;
    expect(sick.expectedOn).toBe("2026-10-27");
    // emp-020 is the no-show of the 27th: no attendance since.
    expect(sick.seenOn).toBeNull();
    expect(sick.status).toBe("not-back");
    expect(notBack(rows)).toContain(sick);
  });
});

describe("audit lines", () => {
  it("every action writes one, with no amount", () => {
    const s = run(hr, policy(3));
    const row = longLeaves(d, s)[0]!;
    const acts: Action[] = list(policy(5), { type: "resume-confirm",
      key: row.key, employeeId: row.employeeId, on: TODAY, note: "",
      by: "x", role: "hr", at: TODAY });
    for (const a of acts) {
      const line = auditFor(a, s, d);
      expect(line, a.type).not.toBeNull();
    }
    const back = run(s, acts[1]!);
    expect(auditFor({ type: "resume-undo", key: row.key,
      by: "x", at: TODAY }, back, d)?.summary).toMatch(/took back/);
    expect(auditFor({ type: "attpay-policy", by: "x", on: TODAY,
      shortDay: "deduct-minutes", graceMinutes: 5, extraHours: "flag" },
    s, d)
      ?.summary).toMatch(/version 1 of attendance in pay/);
  });
});
