import { beforeAll, describe, expect, it } from "vitest";
import { recordDraft } from "../../src/absence/actions";
import { payImpact } from "../../src/absence/impact";
import { absenceFxIfLoaded, loadAbsenceFx } from "../../src/absence/load";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { loadTimeSource } from "../../src/demo/data/time-load";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { payPolicyOf } from "../../src/hrflags/state";
import type { ClockDraft } from "../../src/demo/clock-state";
import { personFor } from "../../src/demo/time-off";
import type { ClockKind } from "@payroll/time-client/clock";

/**
 * Owner ruling 24cg: extra hours, unjustified absence, half day and
 * hours below the standard are flags only; none moves a pay figure
 * until a client's policy says so. The one exception, a person with no
 * payment account held out of the salary file, is pinned by the
 * headline test. The only pay path found in the web demo was a
 * session-recorded unauthorised day in the "Not paid in full" notice;
 * it is behind `payroll.payUnjustifiedAbsence`, off by default.
 */
const src = buildDemoSource();
const d = src.at({});
const TODAY = d.people.asOf;
const NO_SHOW = "emp-020";

const run = (s: DemoState, ...a: Action[]): DemoState =>
  a.reduce((x, y) => reduce(x, y), s);
const noon: DemoState = reduce({ ...INITIAL, role: "hr" },
  { type: "clock-now", time: "12:00" });
const policy = (payUnjustified: boolean): Action => ({
  type: "hrf-paypolicy", by: "x", on: TODAY, noAccountPolicy: "hold",
  cutoffDay: null, payUnjustified });
const unjustified = (s: DemoState): DemoState => run(s, {
  type: "absence-record", draft: recordDraft(d, s, { employeeId: NO_SHOW,
    kind: "unauthorised", startDate: TODAY, endDate: TODAY,
    reason: "No word", fromNoShow: true }) });

beforeAll(async () => {
  await Promise.all([loadTimeSource(), loadAbsenceFx()]);
}, 60000);

const rowOf = (s: DemoState) => payImpact(absenceFxIfLoaded()!, d, s)
  .rows.find((r) => r.employeeId === NO_SHOW);

describe("the headline numbers with the defaults", () => {
  it("net, gross, file, held, October against September, leaver", () => {
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
    expect(h.sifTotalFils).toBe(90843094n);
    expect(h.heldNetFils).toBe(2530000n);
    const r = buildRunSource().at({});
    expect(r.totals.net - r.prev.net).toBe(-1966906n);
    expect(buildPayView().settlements.map((x) => x.total))
      .toContain(19170227n);
  });
  it("the pay effect of an unjustified absence is off", () => {
    expect(payPolicyOf(INITIAL).payUnjustified).toBe(false);
    expect(payPolicyOf(run(INITIAL, policy(true))).payUnjustified)
      .toBe(true);
  });
});

describe("an unjustified absence recorded in the session", () => {
  it("changes no pay figure by default: the notice is as before", () => {
    const before = payImpact(absenceFxIfLoaded()!, d, noon);
    const after = payImpact(absenceFxIfLoaded()!, d, unjustified(noon));
    // Same people, same reasons, same shortfalls in fils.
    const keep = (i: typeof before) => i.rows.map((r) => ({
      id: r.employeeId, codes: r.reasons.map((x) => x.code),
      short: r.short }));
    const noShow = (x: { id: string }) => x.id !== NO_SHOW;
    expect(keep(after).filter(noShow)).toEqual(keep(before)
      .filter(noShow));
    const mine = rowOf(unjustified(noon));
    expect(mine?.reasons.map((r) => r.code) ?? []).not.toContain(
      "unauthorised");
    expect(mine?.short ?? 0n).toBe(0n);
  });

  it("costs the engine's day only once the setting is on", () => {
    const on = unjustified(run(noon, policy(true)));
    const mine = rowOf(on)!;
    expect(mine.reasons.map((r) => r.code)).toContain("unauthorised");
    expect(mine.short! > 0n).toBe(true);
    // Switched off again (a new version), the cost goes away.
    const off = run(on, policy(false));
    expect(rowOf(off)?.short ?? 0n).toBe(0n);
  });

  it("only that person's row moves when the setting is switched on", () => {
    const rec = unjustified(noon);
    const a = payImpact(absenceFxIfLoaded()!, d, rec).rows;
    const b = payImpact(absenceFxIfLoaded()!, d, run(rec, policy(true)))
      .rows;
    const rest = (xs: typeof a) => xs.filter((r) =>
      r.employeeId !== NO_SHOW).map((r) => [r.employeeId, r.short]);
    expect(rest(b)).toEqual(rest(a));
  });
});

const jose = personFor(d, "employee");
const draft = (kind: ClockKind, minute: number): ClockDraft => ({
  employeeId: jose, date: TODAY, kind, minute, madeMs: 1000, via: "phone",
  placeId: null, placeName: null, away: false, awayReason: null,
  geoRule: null, geoOutcome: null, geoFlagged: false,
  distanceBand: null, accuracyM: null, photoRef: null, gaps: [],
  gapReason: null });
const dayOf = (minutes: number): Action[] => [
  { type: "clock-consent", employeeId: jose, agreed: true, on: TODAY,
    noticeVersion: 1 },
  { type: "clock-event", draft: draft("in", 480) },
  { type: "clock-event", draft: draft("out", 480 + minutes) }];

describe("a half day, a short day and extra hours stay flags", () => {
  const shorts = (s: DemoState) => payImpact(absenceFxIfLoaded()!, d, s)
    .rows.filter((r) => r.short !== null && r.short > 0n)
    .map((r) => [r.employeeId, r.short]);
  it.each([["a half day", 230], ["below the standard", 400],
    ["extra hours", 640]])("%s moves no pay figure, setting on or off",
  (_n, minutes) => {
    const base = shorts(noon);
    const worked = run(noon, ...dayOf(minutes));
    expect(shorts(worked)).toEqual(base);
    expect(shorts(run(worked, policy(true)))).toEqual(base);
  });
});
