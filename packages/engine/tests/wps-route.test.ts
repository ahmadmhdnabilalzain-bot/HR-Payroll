import { describe, expect, it } from "vitest";
import { gpssaDeadline, wpsDeadline } from "../src/deadlines/dates";
import {
  deadlinePacksFor,
  NOT_CONFIRMED_TAG,
  ROUTE_NOT_CONFIRMED,
  WPS_ROUTES,
  wpsComputed,
  wpsConfirmed,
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
 * Step 10 of the tenant spec, as decided for register SP01: the dates,
 * alert dates, fine params and the test line are computed for
 * `required` and `unconfirmed` (a missed deadline costs more than an
 * extra alert); only `excluded` hides them. An `unconfirmed` string
 * carries the not-confirmed fragment and says nothing applies. The
 * engine states no value as lawful; it follows the tenant's setting.
 */
const WPS_LINE =
  "WPS 85% paid test (Resolution 340/2026, text unread): not checked";
const TEXT_OF = (v: unknown) => JSON.stringify(v);

describe("the route names", () => {
  it("are the three values, in this order", () => {
    expect([...WPS_ROUTES]).toEqual(["required", "excluded",
      "unconfirmed"]);
  });

  it("wpsComputed is false for excluded only", () => {
    expect(wpsComputed("required")).toBe(true);
    expect(wpsComputed("unconfirmed")).toBe(true);
    expect(wpsComputed("excluded")).toBe(false);
  });

  it("wpsConfirmed is true for required only", () => {
    expect(wpsConfirmed("required")).toBe(true);
    expect(wpsConfirmed("unconfirmed")).toBe(false);
    expect(wpsConfirmed("excluded")).toBe(false);
  });

  it("the fragment says nothing is known and claims nothing", () => {
    expect(ROUTE_NOT_CONFIRMED).toMatch(/not confirmed/);
    expect(ROUTE_NOT_CONFIRMED).toMatch(/the company decides/);
    expect(ROUTE_NOT_CONFIRMED).not.toMatch(/lawful|must|mandatory/i);
  });
});

describe("the deadline packs by route", () => {
  it("required and unconfirmed are the packs themselves", () => {
    expect(deadlinePacksFor("required")).toBe(DEADLINE_PACKS);
    expect(deadlinePacksFor("unconfirmed")).toBe(DEADLINE_PACKS);
  });

  it("unconfirmed keeps every WPS param (nothing is over-hidden)", () => {
    const keys = Object.keys(deadlinePacksFor("unconfirmed")[0]!.params);
    for (const k of WPS_PARAM_KEYS) expect(keys).toContain(k);
    expect(wpsDeadline(2026, 6, deadlinePacksFor("unconfirmed")))
      .toEqual(wpsDeadline(2026, 6));
  });

  it("excluded has no WPS param and keeps every GPSSA one", () => {
    const keep = Object.keys(DEADLINE_PACKS[0]!.params)
      .filter((k) => !WPS_PARAM_KEYS.includes(k));
    expect(keep.length).toBeGreaterThan(0);
    expect(WPS_PARAM_KEYS).toContain("wpsFinePerWorkerFils");
    const keys = Object.keys(deadlinePacksFor("excluded")[0]!.params);
    expect(keys).toEqual(keep);
    for (const k of WPS_PARAM_KEYS) expect(keys, k).not.toContain(k);
  });

  it("the packs of excluded cannot give a WPS date, and are frozen", () => {
    expect(() => wpsDeadline(2026, 6, deadlinePacksFor("excluded")))
      .toThrow();
    expect(Object.isFrozen(deadlinePacksFor("excluded")[0])).toBe(true);
  });
});

describe("wpsDeadlineFor", () => {
  it("required gives the same dates and trace as wpsDeadline", () => {
    const got = wpsDeadlineFor("required", 2026, 6);
    expect(got.route).toBe("required");
    expect(got.deadline).toEqual(wpsDeadline(2026, 6));
    expect(got.deadline?.value).toEqual({ dueDate: "2026-07-01",
      alertFrom: "2026-07-02" });
    expect("note" in got).toBe(false);
  });

  it("unconfirmed gives the same dates, with the framing on every line",
    () => {
      const got = wpsDeadlineFor("unconfirmed", 2026, 6);
      const base = wpsDeadline(2026, 6);
      if (got.route !== "unconfirmed") throw new Error("wrong route");
      expect(got.deadline.value).toEqual(base.value);
      expect(got.note).toBe(ROUTE_NOT_CONFIRMED);
      expect(got.deadline.trace.length).toBe(base.trace.length);
      got.deadline.trace.forEach((l, n) => {
        const b = base.trace[n]!;
        expect(l.label).toBe(`${b.label} (${NOT_CONFIRMED_TAG})`);
        expect({ ...l, label: "" }).toEqual({ ...b, label: "" });
      });
    });

  it("excluded gives no date, no trace and keeps its name", () => {
    expect(wpsDeadlineFor("excluded", 2026, 6))
      .toEqual({ route: "excluded", deadline: null });
  });

  it("the three routes stay different values", () => {
    const [a, b, c] = WPS_ROUTES.map((r) => wpsDeadlineFor(r, 2026, 6));
    expect(a).not.toEqual(b);
    expect(b).not.toEqual(c);
    expect(a).not.toEqual(c);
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

  it("unconfirmed keeps the test line, framed, and changes no other", () => {
    const got = notComputedFor("unconfirmed");
    const framed = `${WPS_LINE}. ${ROUTE_NOT_CONFIRMED}`;
    expect(got).toContain(framed);
    expect(got).not.toContain(WPS_LINE);
    expect(got.length).toBe(NOT_COMPUTED.length);
    expect(got.filter((l) => l !== framed))
      .toEqual(NOT_COMPUTED.filter((l) => l !== WPS_LINE));
  });

  it("excluded drops that one line and nothing else", () => {
    const got = notComputedFor("excluded");
    expect(got).not.toContain(WPS_LINE);
    expect(got.length).toBe(NOT_COMPUTED.length - 1);
    expect(TEXT_OF(got)).not.toMatch(/\bWPS\b|Resolution 340|MOHRE/);
    expect(NOT_COMPUTED.filter((l) => got.includes(l)))
      .toEqual([...got]);
  });

  it("a payslip's figures are the same on every route", () => {
    const run = (route: WpsRoute | undefined) => calculatePayslip(
      fx(route === undefined ? {} : { wpsRoute: route }),
      DEFAULT_PAYROLL_PACKS);
    const base = run(undefined).value;
    expect(base.notComputed).toContain(WPS_LINE);
    expect(run("required").value).toEqual(base);
    for (const r of ["excluded", "unconfirmed"] as const) {
      const { notComputed, ...rest } = run(r).value;
      const { notComputed: _n, ...want } = base;
      expect(rest, r).toEqual(want);
      expect(notComputed, r).not.toContain(WPS_LINE);
    }
    expect(run("unconfirmed").value.notComputed)
      .toEqual([...notComputedFor("unconfirmed")]);
    // The trace (every figure's workings) is identical too.
    expect(run("excluded").trace).toEqual(run(undefined).trace);
    expect(run("unconfirmed").trace).toEqual(run(undefined).trace);
  });
});
