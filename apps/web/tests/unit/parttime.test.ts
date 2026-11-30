import { auditCatalogs, type Flat } from "@payroll/glossary";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { parttime as AR } from "../../src/i18n/ar/parttime";
import { parttime as EN } from "../../src/i18n/en/parttime";
import { flatten } from "../../src/i18n/t";
import { fils, type WorkerClass } from "@payroll/engine";
import { previewFor } from "../../src/parttime/calc";
import {
  PARTTIME_INITIAL, checkPeriods, isHours, periodsOf, whyNotHours,
  whyNotProbation, workforcePeriod,
} from "../../src/parttime/model";
import type { PartTimeOp } from "../../src/parttime/state";
import { sayIn } from "../../src/parttime/words";

/**
 * Part-time hours and the probation log: records start empty, the
 * full-time week is the company's own, a second probation with the
 * same employer is refused unless recorded as another employer with
 * a note, nothing is deleted, and every action writes an audit line
 * without a name or an amount.
 */
const d = buildDemoSource().at({});
const as = (role: Role, s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [] });
const pt = (o: PartTimeOp): Action => ({ type: "pt", ...o } as Action);
const stamp = { by: "emp-x", on: "2026-10-27T10:00:00+04:00" };
const go = (s: DemoState, ...ops: PartTimeOp[]): DemoState =>
  ops.reduce((n, o) => reduce(n, pt(o)), s);
const hr = as("hr");
const AS_OF = "2026-10-27";
const joined = { id: "e1", joiningDate: "2026-01-05",
  probationMonths: 6, probationEndDate: "2026-07-05" };

describe("starting state", () => {
  it("is empty: nobody has hours and no week is set", () => {
    expect(hr.partTime).toEqual(PARTTIME_INITIAL.partTime);
  });
});

describe("hours", () => {
  it("needs the company's week first, and a part-time figure", () => {
    expect(whyNotHours(20, null)).toBe("need-week");
    expect(whyNotHours(40, 40)).toBe("not-part-time");
    expect(whyNotHours(0, 40)).toBe("bad-hours");
    expect(whyNotHours(17.5, 40)).toBeNull();
    expect(isHours(10.123)).toBe(false);
  });
  it("saves and clears hours, one step each", () => {
    const refused = go(hr, { op: "hours", empId: "a", hours: 20, ...stamp });
    expect(refused.partTime.hours).toEqual({});
    const s = go(hr, { op: "week", hours: 40, ...stamp },
      { op: "hours", empId: "a", hours: 20, ...stamp });
    expect(s.partTime.hours).toEqual({ a: 20 });
    const c = go(s, { op: "hours", empId: "a", hours: null, ...stamp });
    expect(c.partTime.hours).toEqual({});
    expect(c.partTime.log.map((l) => l.what)).toEqual(["week", "hours",
      "hours-clear"]);
  });
  it("only HR and the General manager write", () => {
    for (const role of ["it", "manager", "employee"] as const) {
      const s = go(as(role), { op: "week", hours: 40, ...stamp });
      expect(s.partTime.fullTimeHours).toBeNull();
    }
    expect(go(as("gm"), { op: "week", hours: 40, ...stamp })
      .partTime.fullTimeHours).toBe(40);
    expect(go({ ...hr, readOnly: true }, { op: "week", hours: 40,
      ...stamp }).partTime.fullTimeHours).toBeNull();
  });
});

describe("previews (engine)", () => {
  const base = { week: 40, joiningDate: "2020-01-01",
    basicMonthly: fils(1_000_000n), workerClass: "expat-full-time" as
      WorkerClass, asOf: AS_OF };
  it("applies the five-day minimum and the hours share", () => {
    const small = previewFor({ ...base, contract: 4 })!;
    expect(small.leave.days).toBe(5);
    expect(small.leave.minimumApplied).toBe(true);
    const half = previewFor({ ...base, contract: 20 })!;
    expect(half.share).toBe("50.00");
    expect(half.grat?.outcome).toBe("paid");
    expect(half.grat!.amount).toBe(half.grat!.fullTimeAmount / 2n);
  });
  it("is null when the hours are not part-time", () => {
    expect(previewFor({ ...base, contract: 45 })).toBeNull();
  });
  it("gives no gratuity under a year of service", () => {
    const p = previewFor({ ...base, contract: 20,
      joiningDate: "2026-06-01" })!;
    expect(p.grat?.outcome).not.toBe("paid");
  });
});

describe("probation check", () => {
  it("reads the workforce probation and counts a passed one", () => {
    const w = workforcePeriod(joined, AS_OF)!;
    expect(w).toMatchObject({ months: 6, passed: true });
    const c = checkPeriods([w], AS_OF);
    expect(c.flags).toEqual([]);
    expect(c.countsToward).toBe(1);
  });
  it("flags a second probation and one over six months", () => {
    const w = workforcePeriod(joined, AS_OF)!;
    const second = { startDate: "2026-08-01", months: 3, passed: false,
      end: "2026-11-01", from: "pt-1" };
    expect(checkPeriods([w, second], AS_OF).flags).toEqual(["second"]);
    const long = { ...w, months: 7 };
    expect(checkPeriods([long], AS_OF).flags).toEqual(["over"]);
  });
  it("refuses a second probation with the same employer", () => {
    const prior = periodsOf(joined, [], AS_OF);
    const f = { empId: "e1", start: "2026-09-01", months: 3,
      otherEntity: false, note: "" };
    expect(whyNotProbation(f, prior)).toBe("second");
    expect(whyNotProbation({ ...f, otherEntity: true }, prior))
      .toBe("need-note");
    expect(whyNotProbation({ ...f, otherEntity: true, note: "Group co" },
      prior)).toBeNull();
    expect(whyNotProbation({ ...f, months: 7 }, [])).toBe("over");
    expect(whyNotProbation({ ...f, start: "x" }, [])).toBe("bad-date");
    expect(whyNotProbation({ ...f, months: 0 }, [])).toBe("bad-months");
    expect(whyNotProbation({ ...f, empId: "" }, [])).toBe("bad-person");
  });
  it("a start before the first rule pack is not checked, not a crash",
    () => {
      const old = { startDate: "2021-06-01", months: 6, passed: true,
        end: "2021-12-01", from: "workforce" };
      const c = checkPeriods([old], AS_OF);
      expect(c.notChecked).toBe(true);
      expect(c.flags).toEqual([]);
      expect(whyNotProbation({ empId: "e1", start: "2021-06-01",
        months: 3, otherEntity: false, note: "" }, [old])).toBeNull();
      expect(checkPeriods([old, { ...old, startDate: "2026-08-01",
        months: 3 }], AS_OF).flags).toEqual(["second"]);
      expect(sayIn("ar")("flagNoPack").length).toBeGreaterThan(5);
    });
  const add = (o: Partial<Extract<PartTimeOp, { op: "prob-add" }>>):
  PartTimeOp => ({ op: "prob-add", empId: "e1", start: "2026-09-01",
    months: 3, otherEntity: false, note: "",
    workforce: workforcePeriod(joined, AS_OF), asOf: AS_OF, ...stamp,
    ...o });
  it("the reducer refuses the second and writes nothing", () => {
    const s = go(hr, add({}));
    expect(s.partTime.probations).toEqual([]);
    expect(s.partTime.log).toEqual([]);
  });
  it("records a first one, then refuses another", () => {
    const first = go(hr, add({ workforce: null }));
    expect(first.partTime.probations).toHaveLength(1);
    const again = go(first, add({ workforce: null, start: "2027-01-01" }));
    expect(again.partTime.probations).toHaveLength(1);
  });
  it("records a different employer with a note, voids with a reason",
    () => {
      const s = go(hr, add({ otherEntity: true, note: "Group co" }));
      expect(s.partTime.probations[0]).toMatchObject({
        otherEntity: true, voided: null });
      const noReason = go(s, { op: "prob-void", id: "pt-1", reason: " ",
        ...stamp });
      expect(noReason.partTime.probations[0]!.voided).toBeNull();
      const v = go(s, { op: "prob-void", id: "pt-1", reason: "Typo",
        ...stamp });
      expect(v.partTime.probations).toHaveLength(1);
      expect(v.partTime.probations[0]!.voided?.reason).toBe("Typo");
    });
});

describe("every action writes an audit line without names or amounts", () => {
  const ops: PartTimeOp[] = [
    { op: "week", hours: 40, ...stamp },
    { op: "hours", empId: "emp-777", hours: 22.5, ...stamp },
    { op: "prob-add", empId: "emp-777", start: "2026-09-01", months: 3,
      otherEntity: true, note: "Secret note", workforce: null,
      asOf: AS_OF, ...stamp },
    { op: "prob-void", id: "pt-3", reason: "Secret reason", ...stamp }];
  it("covers every op", () => {
    const lines = ops.map((o) => auditFor(pt(o), hr, d));
    for (const l of lines) {
      expect(l).not.toBeNull();
      expect(l!.summary).not.toMatch(/Secret|22\.5|emp-777/);
    }
    expect(new Set(lines.map((l) => l!.action)).size).toBe(ops.length);
  });
});

describe("words and Arabic parity", () => {
  const en = flatten({ parttime: EN }) as Flat;
  const ar = flatten({ parttime: AR }) as Flat;
  it("has the same keys and placeholders in both languages", () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
    const ph = (t: unknown): string[] => String(t)
      .match(/\{\w+\}/g)?.sort() ?? [];
    for (const k of Object.keys(en)) {
      expect(ph(ar[k]), k).toEqual(ph(en[k]));
      expect(String(ar[k]).trim(), k).not.toBe("");
    }
  });
  it("passes the glossary audit: no 'approved', no compliance claim",
    () => {
      const r = auditCatalogs({ en, ar, wpsOnlyKeys: new Set(),
        allow: [] });
      expect(r.open).toEqual([]);
    });
  it("reads 'as we read it', says preview only, and has no button to " +
    "apply", () => {
    expect(EN.previewNote).toContain("Preview only");
    expect(EN.previewNote).toContain("leave policy decides");
    expect(EN.srcLeave).toContain("as we read it");
    expect(EN.srcGrat).toContain("as we read it");
    expect(EN.srcProb).toContain("as we read it");
    expect(EN.refuseSecond).toContain("Art 9(2)");
    for (const k of Object.keys(en)) {
      expect(String(en[k]), k).not.toMatch(/apply to leave balance/i);
      expect(String(en[k]), k).not.toMatch(/\bfined?\b|penalt|complian/i);
    }
  });
  it("fills every placeholder the screens pass", () => {
    const say = sayIn("ar");
    expect(say("weekNow", { hours: 40 })).toContain("40");
    expect(say("logLine", { start: "x", months: 3 })).toContain("3");
  });
});
