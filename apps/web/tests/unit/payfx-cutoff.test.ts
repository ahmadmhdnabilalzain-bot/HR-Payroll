import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import type { FxItem } from "../../src/payfx/effects";
import { buildPayFx } from "../../src/payfx/engine";
import { routeCtxOf, routeFx, routeOne } from "../../src/payfx/route";

/**
 * The cut-off day reaches the pay effects (24bk residual closed): an
 * entry made on or before the cut-off day while the run month is not
 * closed is worked into the run month; otherwise the next run. With no
 * cut-off day (the default) nothing moves.
 */
const d = buildDemoData();
const fx = buildPayFx();

const item = (madeOn: string | null, extra: Partial<FxItem> = {})
  : FxItem => ({ id: `i-${madeOn ?? "none"}`, kind: "claim",
  employeeId: "emp-003", label: "Expense claim: Taxi",
  amount: fils(10000n), direction: "pay", wage: false, months: null,
  principal: null, href: "", madeOn, ...extra });

const ctx = (cutoffDay: number | null, closed = false) =>
  ({ runMonth: "2026-10", closed, cutoffDay });

describe("routing an entry by the cut-off day", () => {
  it("no cut-off day: every entry goes to the next run", () => {
    const s = routeFx([item("2026-10-05"), item("2026-10-27")], ctx(null));
    expect(s.thisRun).toEqual([]);
    expect(s.nextRun).toHaveLength(2);
  });
  it("on or before the cut-off day: the run month", () => {
    expect(routeOne(item("2026-10-20"), ctx(20))?.into).toBe("this");
    expect(routeOne(item("2026-10-21"), ctx(20))?.into).toBe("next");
    expect(routeOne(item("2026-09-29"), ctx(20))?.into).toBe("this");
  });
  it("a closed payroll sends everything to the next run", () => {
    expect(routeOne(item("2026-10-02"), ctx(20, true))?.into)
      .toBe("next");
  });
  it("after the run month, or with no day: the next run", () => {
    expect(routeOne(item("2026-11-01"), ctx(20))?.into).toBe("next");
    expect(routeOne(item(null), ctx(28))).toBeNull();
    expect(routeFx([item(null)], ctx(28)).nextRun).toHaveLength(1);
  });
  it("the cut-off day changes which entries count in each run", () => {
    const items = [item("2026-10-05"), item("2026-10-27")];
    const off = routeFx(items, ctx(null));
    const on = routeFx(items, ctx(10));
    expect(fx.nextRun(off.nextRun).payments).toBe(20000n);
    expect(fx.nextRun(on.nextRun).payments).toBe(10000n);
    const now = fx.thisRun(on.thisRun);
    expect(now.month).toBe("October 2026");
    expect(now.payments).toBe(10000n);
    expect(now.net - now.baseNet).toBe(10000n);
  });
});

describe("the demo store", () => {
  it("default: no cut-off day, the run month open, October", () => {
    const c = routeCtxOf(d, INITIAL);
    expect(c).toEqual({ runMonth: "2026-10", closed: false,
      cutoffDay: null });
  });
  it("a saved cut-off day reaches the routing", () => {
    const s: DemoState = reduce(INITIAL, { type: "hrf-paypolicy", by: "x",
      on: d.people.asOf, noAccountPolicy: "hold", cutoffDay: 28 });
    expect(routeCtxOf(d, s).cutoffDay).toBe(28);
    // Made today (the 27th): kept in October with a cut-off of 28.
    expect(routeOne(item(d.people.asOf), routeCtxOf(d, s))?.into)
      .toBe("this");
  });
});
