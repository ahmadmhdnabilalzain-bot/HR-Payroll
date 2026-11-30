import { describe, expect, it } from "vitest";
import { earn, fits, halvesFor, kindOf, ledgerOf, minutesOf, type Use,
  type WorkDay } from "../../src/compoff/earn";
import { canTake, ledgerFor, seedWork, waitingFor }
  from "../../src/compoff/source";
import { COMPOFF_INITIAL, maySign, stateOf, usesOf, type CoRequest }
  from "../../src/compoff/state";
import { compOffAudit } from "../../src/compoff/audit";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { AR, EN } from "../../src/compoff/words";

const HOLIDAYS: Record<string, string> = { "2026-08-25": "Prophet's Birthday" };
const holidayOn = (d: string): string | null => HOLIDAYS[d] ?? null;
const work = (date: string, inTime: string, outTime: string,
  validDays = 90, employeeId = "e1"): WorkDay => ({ employeeId, date,
  inTime, outTime, source: "punch", validDays });

describe("what earns comp-off", () => {
  it("counts the minutes between the first in and the last out", () => {
    expect(minutesOf("08:00", "16:30")).toBe(510);
    expect(minutesOf("16:00", "08:00")).toBe(0);
  });
  it("gives half a day at 4 hours and a whole day at 7", () => {
    expect([0, 239, 240, 419, 420, 900].map(halvesFor))
      .toEqual([0, 0, 1, 1, 2, 2]);
  });
  it("earns only on a holiday or a Saturday or Sunday", () => {
    // 25 Aug 2026 is a Tuesday holiday; 12 Sep a Saturday; 14 Sep a Monday.
    expect(kindOf("2026-08-25", "Prophet's Birthday")).toBe("holiday");
    expect(kindOf("2026-09-12", null)).toBe("rest");
    expect(kindOf("2026-09-13", null)).toBe("rest");
    expect(kindOf("2026-09-14", null)).toBeNull();
    const g = earn([work("2026-08-25", "08:00", "16:00"),
      work("2026-09-12", "09:00", "11:00"),
      work("2026-09-14", "08:00", "17:00")], holidayOn);
    expect(g.map((x) => [x.workedOn, x.kind, x.halves, x.label]))
      .toEqual([["2026-08-25", "holiday", 2, "Prophet's Birthday"]]);
  });
  it("counts one grant a person a day, and sets the expiry", () => {
    const g = earn([work("2026-09-12", "08:00", "16:00", 60),
      work("2026-09-12", "08:00", "17:00", 60)], holidayOn);
    expect(g).toHaveLength(1);
    expect(g[0]!.expiresOn).toBe("2026-11-11");
  });
});

describe("expiry and use", () => {
  const grants = earn([work("2026-06-17", "08:00", "16:00", 90,
    "e1"), work("2026-10-10", "08:00", "16:00", 90, "e1")], (d) =>
    d === "2026-06-17" ? "Islamic New Year" : null);
  const use = (id: string, date: string, halves: number,
    state: Use["state"] = "signed"): Use => ({ id, employeeId: "e1", date,
    halves, state });

  it("lapses what is not taken by the expiry date, and shows it", () => {
    // 17 Jun + 90 days = 15 Sep: lapsed by 27 Oct. 10 Oct lasts to Jan.
    const l = ledgerOf(grants, [], "2026-10-27");
    expect(l.rows.map((r) => [r.workedOn, r.state, r.lapsed, r.left]))
      .toEqual([["2026-06-17", "lapsed", 2, 0],
        ["2026-10-10", "available", 0, 2]]);
    expect([l.earned, l.lapsed, l.left]).toEqual([4, 2, 2]);
  });
  it("is expiring with 30 days or fewer left, on its last day too", () => {
    const g = earn([work("2026-08-25", "08:00", "16:00")], holidayOn);
    expect(ledgerOf(g, [], "2026-11-23").rows[0]!.state).toBe("expiring");
    expect(ledgerOf(g, [], "2026-11-24").rows[0]!.state).toBe("lapsed");
    expect(ledgerOf(g, [], "2026-10-23").rows[0]!.state).toBe("available");
  });
  it("takes a signed day from the balance, a waiting one holds it", () => {
    const l = ledgerOf(grants, [use("a", "2026-11-02", 1),
      use("b", "2026-11-03", 1, "waiting")], "2026-10-27");
    expect([l.taken, l.held, l.left]).toEqual([1, 1, 0]);
  });
  it("takes from the grant that expires first", () => {
    const g = earn([work("2026-09-12", "08:00", "16:00"),
      work("2026-10-10", "08:00", "16:00")], holidayOn);
    const l = ledgerOf(g, [use("a", "2026-11-02", 2)], "2026-10-27");
    expect(l.rows.map((r) => r.taken)).toEqual([2, 0]);
  });
  it("cannot take a day after the grant lapsed, nor before it was earned",
    () => {
      expect(fits(grants, [], "2026-10-27", "e1", "2026-11-02", 4)).toBe(false);
      expect(fits(grants, [], "2026-10-27", "e1", "2026-11-02", 2)).toBe(true);
      // The June grant had lapsed by November: only the October one is left.
      expect(fits(grants, [use("a", "2026-11-02", 2)], "2026-10-27", "e1",
        "2026-11-03", 1)).toBe(false);
      // A day off before the day was worked draws on nothing.
      expect(fits(grants, [], "2026-10-27", "e1", "2026-10-01", 1))
        .toBe(false);
    });
  it("is for one person: someone else's days are not mine", () => {
    expect(fits(grants, [], "2026-10-27", "e2", "2026-11-02", 1)).toBe(false);
  });
  it("a day taken before the expiry stays taken after it", () => {
    const l = ledgerOf(grants, [use("a", "2026-09-01", 2)], "2026-10-27");
    expect(l.rows[0]!.state).toBe("used");
    expect(l.lapsed).toBe(0);
  });
});

const d = buildDemoSource().at({});
const ME = d.people.personas().employeeId;
const MANAGER = d.people.personas().managerId;
const step = (s: DemoState, a: Action): DemoState => reduce(s, a);
const ask = (s: DemoState, date: string, halves: number, by = ME,
  reason = "Family"): DemoState => step(s, { type: "co-ask",
  employeeId: by, date, halves, reason,
  approverId: d.people.person(by)?.approverId ?? "",
  fits: canTake(d, s, by, date, halves), by, on: d.people.asOf });

describe("the demo's own ledger", () => {
  it("is empty of requests and changes no headline figure", () => {
    expect(INITIAL.compOff).toEqual(COMPOFF_INITIAL.compOff);
    const h = d.headline();
    expect(h.netTotalFils).toBe(93373094n);
    expect(h.grossTotalFils).toBe(93868094n);
  });
  it("has punches on holidays and rest days for the employee", () => {
    const mine = seedWork(d).filter((w) => w.employeeId === ME);
    expect(mine.length).toBeGreaterThan(1);
    const l = ledgerFor(d, INITIAL, ME);
    expect(l.lapsed).toBeGreaterThan(0);
    expect(l.left).toBeGreaterThan(0);
  });
});

describe("request, sign off, use", () => {
  const day = "2026-11-02";
  it("a request waits for the person it is addressed to", () => {
    const s = ask(INITIAL, day, 2);
    const r = s.compOff.requests[0]!;
    expect(stateOf(r)).toBe("waiting");
    expect(r.approverId).toBe(d.people.person(ME)?.approverId);
    expect(waitingFor(d, s, MANAGER)).toEqual([r.id]);
    // It holds the days but does not take them yet.
    const l = ledgerFor(d, s, ME);
    expect([l.held, l.taken]).toEqual([2, 0]);
  });
  it("sign-off reduces the balance; undo gives it back", () => {
    const base = ledgerFor(d, INITIAL, ME).left;
    let s = ask(INITIAL, day, 2);
    const id = s.compOff.requests[0]!.id;
    s = step({ ...s, role: "manager" }, { type: "co-sign", id,
      by: MANAGER, on: d.people.asOf });
    expect(stateOf(s.compOff.requests[0]!)).toBe("signed");
    const l = ledgerFor(d, s, ME);
    expect([l.taken, l.held, l.left]).toEqual([2, 0, base - 2]);
    s = step(s, { type: "co-undo", id, by: MANAGER });
    // Taking the sign-off back returns it to waiting: held, not taken.
    expect(stateOf(s.compOff.requests[0]!)).toBe("waiting");
    expect([ledgerFor(d, s, ME).taken, ledgerFor(d, s, ME).held])
      .toEqual([0, 2]);
    s = step(s, { type: "co-withdraw", id, by: ME, on: d.people.asOf });
    expect(ledgerFor(d, s, ME).left).toBe(base);
  });
  it("a declined request frees the days and keeps the reason", () => {
    let s = ask(INITIAL, day, 2);
    const id = s.compOff.requests[0]!.id;
    s = step({ ...s, role: "manager" }, { type: "co-decline", id,
      by: MANAGER, on: d.people.asOf, reason: "Month end close" });
    expect(s.compOff.requests[0]!.decision?.reason).toBe("Month end close");
    expect(ledgerFor(d, s, ME).held).toBe(0);
  });
  it("a decline needs a reason; nobody signs their own", () => {
    const s = ask(INITIAL, day, 2);
    const id = s.compOff.requests[0]!.id;
    const m = { ...s, role: "manager" as const };
    expect(step(m, { type: "co-decline", id, by: MANAGER,
      on: d.people.asOf, reason: " " })).toBe(m);
    const self = { ...s, role: "employee" as const };
    expect(step(self, { type: "co-sign", id, by: ME, on: d.people.asOf }))
      .toBe(self);
    expect(maySign({ role: "employee" }, s.compOff.requests[0]!, ME))
      .toBe(false);
  });
  it("refuses more than the balance covers, a past day, a duplicate", () => {
    const left = ledgerFor(d, INITIAL, ME).left;
    expect(ask(INITIAL, day, 2).compOff.requests).toHaveLength(1);
    // Two whole days against a smaller balance.
    let s = INITIAL;
    for (let i = 0; i < left / 2 + 1; i++) {
      s = ask(s, `2026-11-${String(2 + i).padStart(2, "0")}`, 2);
    }
    expect(s.compOff.requests).toHaveLength(Math.floor(left / 2));
    expect(ask(INITIAL, "2026-10-26", 1)).toBe(INITIAL);
    const once = ask(INITIAL, day, 1);
    expect(ask(once, day, 1)).toBe(once);
    expect(ask(INITIAL, day, 2, ME, "x")).toBe(INITIAL);
  });
  it("the person can withdraw while it waits, not after", () => {
    let s = ask(INITIAL, day, 1);
    const id = s.compOff.requests[0]!.id;
    s = step(s, { type: "co-withdraw", id, by: ME, on: d.people.asOf });
    expect(stateOf(s.compOff.requests[0]!)).toBe("withdrawn");
    expect(usesOf(s.compOff.requests)).toEqual([]);
    const other = ask(INITIAL, day, 1);
    expect(step(other, { type: "co-withdraw", id, by: MANAGER,
      on: d.people.asOf })).toBe(other);
  });
  it("the IT manager and a read-only seat change nothing", () => {
    const s = { ...INITIAL, role: "it" as const };
    expect(ask(s, day, 1)).toBe(s);
    const ro = { ...INITIAL, readOnly: true };
    expect(ask(ro, day, 1)).toBe(ro);
  });
});

describe("HR adds work and sets the rule", () => {
  const hr = { ...INITIAL, role: "hr" as const };
  const on = d.people.asOf;
  const WHO = d.people.people().map((p) => p.id).find((id) =>
    seedWork(d).every((w) => w.employeeId !== id))!;
  const add = (s: DemoState, date: string, who = WHO): DemoState =>
    step(s, { type: "co-work", employeeId: who, date, inTime: "08:00",
      outTime: "17:00", by: "hr", on });
  it("adds a worked day that earns, once, and never in the future", () => {
    const s = add(hr, "2026-10-17");
    expect(s.compOff.work).toHaveLength(1);
    expect(ledgerFor(d, s, WHO).earned).toBe(2);
    expect(add(s, "2026-10-17")).toBe(s);
    expect(add(hr, "2026-11-01")).toBe(hr);
    const emp = { ...INITIAL, role: "employee" as const };
    expect(step(emp, { type: "co-work", employeeId: WHO,
      date: "2026-10-17", inTime: "08:00", outTime: "17:00", by: "x", on }))
      .toBe(emp);
  });
  it("a rule change applies to days recorded after it", () => {
    let s = step(hr, { type: "co-rule", validDays: 30, by: "hr", on });
    s = add(s, "2026-10-17");
    const g = ledgerFor(d, s, WHO).rows[0]!;
    expect(g.expiresOn).toBe("2026-11-16");
    expect(s.compOff.log).toHaveLength(1);
    expect(step(hr, { type: "co-rule", validDays: 3, by: "hr", on }))
      .toBe(hr);
    expect(step(hr, { type: "co-rule", validDays: 90.5, by: "hr", on }))
      .toBe(hr);
  });
  it("writes an audit line for each action, none for a refusal", () => {
    const ctx = (s: DemoState) => ({ s, d, who: "HR manager",
      make: (action: string, area: string, subject: object,
        summary: string) => ({ action, area, actorId: "x", on, subject,
        summary }) }) as never;
    const s = ask(INITIAL, "2026-11-02", 2);
    const a = compOffAudit({ type: "co-ask", employeeId: ME, date:
      "2026-11-02", halves: 2, reason: "private words", approverId: "m",
    fits: true, by: ME, on }, ctx(INITIAL));
    expect(a?.action).toBe("time.comp-off-asked");
    expect(a?.summary).not.toContain("private words");
    const id = s.compOff.requests[0]!.id;
    const sign = compOffAudit({ type: "co-sign", id, by: MANAGER, on },
      ctx(s));
    expect(sign?.action).toBe("time.comp-off-signed");
    expect(compOffAudit({ type: "co-sign", id: "nope", by: MANAGER, on },
      ctx(s))).toBeNull();
  });
});

describe("the words", () => {
  it("English and Arabic have the same keys", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });
});

export type { CoRequest };
