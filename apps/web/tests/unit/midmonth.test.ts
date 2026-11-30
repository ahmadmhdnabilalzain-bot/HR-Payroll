import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { auditFor } from "../../src/demo/audit-actions";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { sumProblemsOf } from "./midmonth-helpers";
import {
  MID_DEFAULT,
  midPolicyOf,
  reduceMidMonth,
} from "../../src/midmonth/state";
import { buildPayFx } from "../../src/payfx/engine";
import type { MidChangeIn } from "../../src/payfx/midmonth";
import {
  midMonthExplain,
  midMonthPayExplain,
} from "../../src/payfx/midmonth-explain";

/**
 * Mid-month salary change (PAY-031). Default policy: a flag, no pay
 * figure moves and the headline stays. Prorate: the run month's
 * payslip is worked out again by days at the old and the new rate.
 */
const d = buildDemoData();
const fx = buildPayFx();
const TODAY = d.people.asOf;
const ID = "emp-003";
const people = fx.midMonth([], "flag").people;
const me = people.find((p) => p.employeeId === ID)!;

const change = (over: Partial<MidChangeIn> = {}): MidChangeIn => ({
  id: "mid-001", employeeId: ID, newBasic: fils(me.basic + 100000n),
  newAllowances: me.allowances, effective: "2026-10-16", signedOff: true,
  ...over });
const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);

describe("the policy", () => {
  it("is a flag by default and versioned when saved", () => {
    expect(midPolicyOf(INITIAL)).toBe(MID_DEFAULT);
    expect(MID_DEFAULT).toBe("flag");
    const s = reduceMidMonth({ midPolicy: [], midChanges: [] },
      { type: "midmonth-policy", by: "x", on: TODAY, value: "prorate" });
    expect(s.midPolicy[0]).toMatchObject({ version: 1, value: "prorate" });
    expect(midPolicyOf(s)).toBe("prorate");
  });
});

describe("the maths on a worked example", () => {
  it("October has 31 days: a change on day 16 is 15 and 16 days", () => {
    const r = fx.midMonth([change()], "prorate").rows[0]!;
    expect(r.split.daysInMonth).toBe(31);
    expect([r.split.old.days, r.split.new.days]).toEqual([15, 16]);
    expect(r.split.old.basicRate).toBe(me.basic);
    expect(r.split.new.basicRate).toBe(me.basic + 100000n);
    expect(r.split.total).toBe(r.split.old.total + r.split.new.total);
    // 1,000.00 more a month for 16 of 31 days is 516.13; each part is
    // rounded once, so the sum may differ from that by a fil.
    const gap = r.split.change - 51613n;
    expect(gap >= -1n && gap <= 1n).toBe(true);
    expect(r.split.new.basic).toBe((me.basic + 100000n) * 16n / 31n +
      ((me.basic + 100000n) * 16n % 31n * 2n >= 31n ? 1n : 0n));
  });
  it("prorate and signed off: the net moves and explains", () => {
    const r = fx.midMonth([change()], "prorate").rows[0]!;
    expect(r.applied).toBe(true);
    expect(r.netAfter).not.toBe(r.netBefore);
    expect(r.netAfter).toBe(r.netIfProrated);
    expect(r.after.gross - r.before.gross).toBeGreaterThanOrEqual(
      r.split.change);
    const e = midMonthExplain(r, "Name", "scope");
    expect(sumProblemsOf(e)).toEqual([]);
    expect(sumProblemsOf(midMonthPayExplain(r, "Name", "scope")))
      .toEqual([]);
    expect(r.trace.map((l) => l.id)).toContain("mid.total");
  });
  it("a cut lowers the net", () => {
    const r = fx.midMonth([change({ newBasic: fils(me.basic - 100000n) })],
      "prorate").rows[0]!;
    expect(r.netAfter < r.netBefore).toBe(true);
  });
  it("flag policy, or not signed off: nothing moves", () => {
    const f = fx.midMonth([change()], "flag").rows[0]!;
    expect(f.applied).toBe(false);
    expect(f.netAfter).toBe(f.netBefore);
    expect(f.netIfProrated).not.toBe(f.netBefore);
    const u = fx.midMonth([change({ signedOff: false })], "prorate")
      .rows[0]!;
    expect(u.applied).toBe(false);
    expect(u.netAfter).toBe(u.netBefore);
    expect(sumProblemsOf(midMonthExplain(f, "Name", "scope")))
      .toEqual([]);
  });
  it("a change dated outside the run month is not listed", () => {
    expect(fx.midMonth([change({ effective: "2026-09-16" }),
      change({ effective: "2026-11-02" })], "prorate").rows).toEqual([]);
  });
});

describe("actions and the audit trail", () => {
  const hr: DemoState = { ...INITIAL, role: "hr" };
  const add: Action = { type: "midmonth-add", employeeId: ID,
    newBasic: fils(1200000n), newAllowances: fils(500000n),
    effective: "2026-10-16", reason: "Promotion", by: "x", on: TODAY };
  it("enter then sign off; a second sign-off changes nothing", () => {
    const s = run(hr, add);
    expect(s.midChanges).toHaveLength(1);
    expect(s.midChanges[0]).toMatchObject({ id: "mid-001",
      signedBy: null });
    const t = run(s, { type: "midmonth-signoff", id: "mid-001",
      by: "gm", on: TODAY });
    expect(t.midChanges[0]!.signedBy).toBe("gm");
    const u = run(t, { type: "midmonth-signoff", id: "mid-001",
      by: "other", on: TODAY });
    expect(u.midChanges[0]!.signedBy).toBe("gm");
  });
  it("every action writes an audit line", () => {
    const s = run(hr, add);
    const lines = [
      auditFor({ type: "midmonth-policy", by: "x", on: TODAY,
        value: "prorate" }, hr, d),
      auditFor(add, hr, d),
      auditFor({ type: "midmonth-signoff", id: "mid-001", by: "gm",
        on: TODAY }, s, d)];
    expect(lines.map((l) => l?.action)).toEqual(["pay.mid-month-policy",
      "pay.mid-month-change", "pay.mid-month-signoff"]);
    expect(lines[0]?.summary).toMatch(/version 1 of the mid-month/);
    expect(lines[2]?.summary).toMatch(/signed off the salary change/);
  });
});

describe("the headline stays with the default policy", () => {
  it("net, gross, file and held are unchanged", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
  });
  it("even a signed-off change moves no headline figure", () => {
    fx.midMonth([change()], "prorate");
    expect(d.headline().netTotalFils).toBe(93373094n);
  });
});
