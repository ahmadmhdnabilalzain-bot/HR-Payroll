import { describe, expect, it } from "vitest";
import { gpssaDeadline, wpsDeadline } from "../src/deadlines/dates";
import {
  deadlinePacksFor,
  WPS_ROUTES,
  wpsComputed,
  wpsDeadlineFor,
  type WpsRoute,
} from "../src/deadlines/wps-route";
import { NOT_COMPUTED, notComputedFor } from "../src/payroll/not-computed";
import {
  calculatePayslip,
  DEFAULT_PAYROLL_PACKS,
} from "../src/payroll/payslip";
import { DEADLINE_PACKS, WPS_PARAM_KEYS } from "../src/rules/deadlines-pack";
import { fx } from "./payroll-fixture";

/**
 * Step 10 of the tenant spec: the WPS dates, fine figures and WPS
 * wording are computed or emitted only on the `required` route. The
 * engine states no value as lawful; it follows the tenant's setting.
 * `excluded` and `unconfirmed` give the same result and stay different
 * values.
 */
const OFF: readonly WpsRoute[] = ["excluded", "unconfirmed"];
const WPS_LINE =
  "WPS 85% paid test (Resolution 340/2026, text unread): not checked";
const TEXT_OF = (v: unknown) => JSON.stringify(v);

describe("the route names", () => {
  it("are the three values, in this order", () => {
    expect([...WPS_ROUTES]).toEqual(["required", "excluded",
      "unconfirmed"]);
  });

  it("wpsComputed is true for required only", () => {
    expect(wpsComputed("required")).toBe(true);
    for (const r of OFF) expect(wpsComputed(r), r).toBe(false);
  });
});

describe("the deadline packs by route", () => {
  it("required is the packs themselves, untouched", () => {
    expect(deadlinePacksFor("required")).toBe(DEADLINE_PACKS);
  });

  it("the other routes have no WPS param and keep every GPSSA one", () => {
    const keep = Object.keys(DEADLINE_PACKS[0]!.params)
      .filter((k) => !WPS_PARAM_KEYS.includes(k));
    expect(keep.length).toBeGreaterThan(0);
    expect(WPS_PARAM_KEYS).toContain("wpsFinePerWorkerFils");
    for (const r of OFF) {
      const keys = Object.keys(deadlinePacksFor(r)[0]!.params);
      expect(keys, r).toEqual(keep);
      for (const k of WPS_PARAM_KEYS) expect(keys, `${r} ${k}`)
        .not.toContain(k);
    }
  });

  it("the packs of a non-required route cannot give a WPS date", () => {
    for (const r of OFF) {
      expect(() => wpsDeadline(2026, 6, deadlinePacksFor(r)), r)
        .toThrow();
    }
  });

  it("the packs are frozen, as the originals are", () => {
    for (const r of OFF) {
      expect(Object.isFrozen(deadlinePacksFor(r)[0]), r).toBe(true);
    }
  });
});

describe("wpsDeadlineFor", () => {
  it("required gives the same dates and trace as wpsDeadline", () => {
    const got = wpsDeadlineFor("required", 2026, 6);
    expect(got.route).toBe("required");
    expect(got.deadline).toEqual(wpsDeadline(2026, 6));
    expect(got.deadline?.value).toEqual({ dueDate: "2026-07-01",
      alertFrom: "2026-07-02" });
  });

  it("each other route gives no date, no trace and keeps its name", () => {
    for (const r of OFF) {
      const got = wpsDeadlineFor(r, 2026, 6);
      expect(got, r).toEqual({ route: r, deadline: null });
    }
    expect(wpsDeadlineFor("excluded", 2026, 6))
      .not.toEqual(wpsDeadlineFor("unconfirmed", 2026, 6));
  });

  it("GPSSA dates do not depend on the route (nothing is over-hidden)",
    () => {
      const want = gpssaDeadline(2026, 6);
      expect(want.value).toEqual({ payableFrom: "2026-07-01",
        lastDay: "2026-07-15" });
      for (const r of WPS_ROUTES) {
        expect(gpssaDeadline(2026, 6, deadlinePacksFor(r)), r)
          .toEqual(want);
      }
    });
});

describe("the payslip's not-computed list", () => {
  it("required is NOT_COMPUTED itself, and still names the WPS test", () => {
    expect(notComputedFor("required")).toBe(NOT_COMPUTED);
    expect(notComputedFor()).toBe(NOT_COMPUTED);
    expect(NOT_COMPUTED).toContain(WPS_LINE);
  });

  it("the other routes drop that one line and nothing else", () => {
    for (const r of OFF) {
      const got = notComputedFor(r);
      expect(got, r).not.toContain(WPS_LINE);
      expect(got.length, r).toBe(NOT_COMPUTED.length - 1);
      expect(TEXT_OF(got)).not.toMatch(/\bWPS\b|Resolution 340|MOHRE/);
      expect(NOT_COMPUTED.filter((l) => got.includes(l)))
        .toEqual([...got]);
    }
  });

  it("a payslip's figures are the same on every route", () => {
    const run = (route: WpsRoute | undefined) => calculatePayslip(
      fx(route === undefined ? {} : { wpsRoute: route }),
      DEFAULT_PAYROLL_PACKS);
    const base = run(undefined).value;
    expect(base.notComputed).toContain(WPS_LINE);
    expect(run("required").value).toEqual(base);
    for (const r of OFF) {
      const { notComputed, ...rest } = run(r).value;
      const { notComputed: _n, ...want } = base;
      expect(rest, r).toEqual(want);
      expect(notComputed, r).not.toContain(WPS_LINE);
    }
    // The trace (every figure's workings) is identical too.
    expect(run("excluded").trace).toEqual(run(undefined).trace);
  });
});
