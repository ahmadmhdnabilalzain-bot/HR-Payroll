import { describe, expect, it } from "vitest";
import { mayOpen as bonusPageOpens } from "../../src/desk/bonus/model";
import type { Viewer as DeskViewer } from "../../src/desk/ctx";
import type { Role } from "../../src/demo/state";
import { mayOpen } from "../../src/nav/registry";
import type { Seat } from "../../src/nav/seats";
import type { AreaRoute } from "../../src/nav/types";

// The route guard judges a URL by its area, so these tests call
// `mayOpen(seat, route)` with the same route a `#/...` link carries.
const ROLES: readonly Role[] = ["hr", "gm", "it", "manager", "employee"];

const route = (section: string, ...rest: string[]): AreaRoute =>
  ({ section: section as AreaRoute["section"], rest });

/** Every base role as a plain seat (no grants, not read-only). */
const base = (role: Role): Seat => ({ role, grants: [] });

/** The chairman: a General manager base with the read-only grant. */
const CHAIRMAN: Seat = { role: "gm", grants: ["chairman_readonly"],
  readOnly: true };

/** A read-only HR or GM seat with no grants: reads nothing it lists. */
const readOnlyHr: Seat = { role: "hr", grants: [], readOnly: true };
const readOnlyGm: Seat = { role: "gm", grants: [], readOnly: true };

/** Refusal and admission for a list of seats, as one comparable row. */
const verdicts = (seats: readonly [string, Seat][], r: AreaRoute) =>
  seats.map(([name, seat]) => [name, mayOpen(seat, r)] as const);

const named = (roles: readonly Role[]): [string, Seat][] =>
  roles.map((r) => [r, base(r)]);

describe("pay extras: #/acct-split (HR and General manager)", () => {
  const r = route("acct-split");

  it("admits the HR and General manager seats", () => {
    expect(verdicts(named(["hr", "gm"]), r)).toEqual([
      ["hr", true], ["gm", true]]);
  });

  it("refuses the IT, manager and employee seats by URL", () => {
    expect(verdicts(named(["it", "manager", "employee"]), r)).toEqual([
      ["it", false], ["manager", false], ["employee", false]]);
  });

  it("refuses the read-only chairman and read-only HR or GM", () => {
    expect(verdicts([["chairman", CHAIRMAN], ["hr-ro", readOnlyHr],
      ["gm-ro", readOnlyGm]], r)).toEqual([
      ["chairman", false], ["hr-ro", false], ["gm-ro", false]]);
  });
});

describe("pay extras: #/acct-split-me (employee only)", () => {
  const r = route("acct-split-me");

  it("admits the employee seat", () => {
    expect(mayOpen(base("employee"), r)).toBe(true);
  });

  it("refuses HR, General manager, manager and IT by URL", () => {
    expect(verdicts(named(["hr", "gm", "manager", "it"]), r)).toEqual([
      ["hr", false], ["gm", false], ["manager", false], ["it", false]]);
  });

  it("refuses the read-only chairman by URL", () => {
    expect(mayOpen(CHAIRMAN, r)).toBe(false);
  });
});

describe("pay extras: #/bankchan/status (HR and General manager)", () => {
  const r = route("bankchan", "status");

  it("admits the HR and General manager seats", () => {
    expect(verdicts(named(["hr", "gm"]), r)).toEqual([
      ["hr", true], ["gm", true]]);
  });

  it("refuses the employee, manager and IT seats by URL", () => {
    expect(verdicts(named(["employee", "manager", "it"]), r)).toEqual([
      ["employee", false], ["manager", false], ["it", false]]);
  });

  it("refuses the read-only chairman and read-only HR or GM", () => {
    expect(verdicts([["chairman", CHAIRMAN], ["hr-ro", readOnlyHr],
      ["gm-ro", readOnlyGm]], r)).toEqual([
      ["chairman", false], ["hr-ro", false], ["gm-ro", false]]);
  });
});

describe("pay extras: the bonus pool on the bonus page", () => {
  const r = route("desk", "bonus");

  // The page's own rule (desk/bonus/model.ts): not read-only, and HR or
  // the General manager. The guard must agree with it for every seat.
  const deskSeat = (s: Seat): DeskViewer => ({ role: s.role, me: "viewer",
    readOnly: s.readOnly === true, grants: s.grants,
    reports: new Set<string>() });

  it("admits the HR and General manager seats", () => {
    expect(verdicts(named(["hr", "gm"]), r)).toEqual([
      ["hr", true], ["gm", true]]);
  });

  it("refuses the IT, manager and employee seats by URL", () => {
    expect(verdicts(named(["it", "manager", "employee"]), r)).toEqual([
      ["it", false], ["manager", false], ["employee", false]]);
  });

  it("refuses the read-only chairman and read-only HR or GM", () => {
    expect(verdicts([["chairman", CHAIRMAN], ["hr-ro", readOnlyHr],
      ["gm-ro", readOnlyGm]], r)).toEqual([
      ["chairman", false], ["hr-ro", false], ["gm-ro", false]]);
  });

  it("agrees with the page's own rule for every role and seat", () => {
    const seats: [string, Seat][] = [...ROLES.map((x): [string, Seat] =>
      [x, base(x)]), ["chairman", CHAIRMAN], ["hr-ro", readOnlyHr],
    ["gm-ro", readOnlyGm]];
    for (const [name, seat] of seats) {
      expect([name, mayOpen(seat, r)])
        .toEqual([name, bonusPageOpens(deskSeat(seat))]);
    }
  });
});

describe("pay extras: #/reports/dews-statement (HR and GM)", () => {
  const r = route("reports", "dews-statement");

  it("admits the HR and General manager seats", () => {
    expect(verdicts(named(["hr", "gm"]), r)).toEqual([
      ["hr", true], ["gm", true]]);
  });

  it("refuses the IT, manager and employee seats by URL", () => {
    expect(verdicts(named(["it", "manager", "employee"]), r)).toEqual([
      ["it", false], ["manager", false], ["employee", false]]);
  });

  it("refuses the read-only chairman and read-only HR or GM", () => {
    expect(verdicts([["chairman", CHAIRMAN], ["hr-ro", readOnlyHr],
      ["gm-ro", readOnlyGm]], r)).toEqual([
      ["chairman", false], ["hr-ro", false], ["gm-ro", false]]);
  });

  it("refuses an employee who holds the finance officer grant", () => {
    const fo: Seat = { role: "employee", grants: ["finance_officer"] };
    expect(mayOpen(fo, r)).toBe(false);
  });
});

describe("pay extras: #/acct-split-me, read-only HR and GM", () => {
  const r = route("acct-split-me");

  it("refuses the read-only HR and read-only General manager by URL", () => {
    expect(verdicts([["hr-ro", readOnlyHr], ["gm-ro", readOnlyGm]], r))
      .toEqual([["hr-ro", false], ["gm-ro", false]]);
  });
});
