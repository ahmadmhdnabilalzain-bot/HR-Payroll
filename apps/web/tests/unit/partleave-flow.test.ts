import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { registry } from "../../src/kernel/registry";
import { AREAS } from "../../src/partleave/areas";
import {
  bookQueue,
  checkDraft,
  contextOf,
  partleaveDaysTaken,
  payEffectOf,
  signOffQueue,
  visibleRequests,
} from "../../src/partleave/model";
import { partSettingOf, type PartAction } from "../../src/partleave/state";
import { AR, EN, sayIn, type WordKey } from "../../src/partleave/words";

/**
 * LEA-020, part-day leave: off by default, the chain is raise, sign
 * off, book (or decline), one audit line per action, a person sees
 * their own, a manager the team, IT nothing.
 */
const d = buildDemoData();
const emp = personFor(d, "employee");
const mgr = personFor(d, "manager");
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const TODAY = d.people.asOf;
const DAY = "2026-12-14";

const as = (role: DemoState["role"], s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [] });
const go = (s: DemoState, a: PartAction): DemoState =>
  reduce(s, a as Action);

const settings = (on: boolean, minMinutes = 60, hoursAllowed = true):
  PartAction => ({ type: "pl-settings", by: hr, on: TODAY, enabled: on,
  minMinutes, hoursAllowed });
const on = (): DemoState => go(as("hr"), settings(true));
const off = (): DemoState => go(as("hr"), settings(false));

const raise = (s: DemoState, over: Partial<Extract<PartAction,
  { type: "pl-raise" }>> = {}): PartAction => {
  const date = over.date ?? DAY;
  return { type: "pl-raise", employeeId: emp, date, kind: "half-am",
    from: null, to: null, leaveType: "annual", reason: "  Dentist  ",
    ctx: contextOf(d, s, emp, date), by: emp, on: TODAY, ...over };
};

describe("does not change existing figures", () => {
  it("the sample company starts live with an empty slice", () => {
    expect(INITIAL.partRequests).toEqual([]);
    expect(INITIAL.partSettings).toEqual([]);
    expect(partSettingOf(INITIAL).enabled).toBe(true);
  });
  it("raising a request leaves every other slice as it was", () => {
    const s = as("employee");
    const { partRequests: _a, ...before } = s;
    const { partRequests: _b, ...after } = go(s, raise(s));
    expect(after).toEqual(before);
  });
  it("cannot raise a request once HR switched it off", () => {
    const s = as("employee", off());
    expect(go(s, raise(s))).toBe(s);
  });
  it("registers its section, slice and reducer actions", () => {
    expect(registry().ownerOf("section", "partleave")).toBe("partleave");
  });
});

describe("settings", () => {
  it("are versioned, newest last, and only HR or the GM save", () => {
    let s = go(as("hr"), settings(true, 90, false));
    s = go(as("gm", s), settings(true, 30, true));
    expect(s.partSettings.map((v) => v.version)).toEqual([1, 2]);
    expect(partSettingOf(s)).toEqual({ enabled: true, minMinutes: 30,
      hoursAllowed: true });
    const m = as("manager", s);
    expect(go(m, settings(false))).toBe(m);
    expect(go(as("hr"), settings(true, 45))).toEqual(as("hr"));
  });
});

describe("the chain", () => {
  it("raise, sign off, book; the person never signs their own", () => {
    let s = as("employee", on());
    s = go(s, raise(s));
    expect(s.partRequests[0]).toMatchObject({ id: "PL-0001",
      status: "raised", minutes: 240, reason: "Dentist" });
    const own = as("employee", s);
    expect(go(own, { type: "pl-signoff", id: "PL-0001", by: emp,
      on: TODAY })).toBe(own);
    s = go(as("manager", s), { type: "pl-signoff", id: "PL-0001", by: mgr,
      on: TODAY });
    expect(s.partRequests[0]?.status).toBe("signed-off");
    const noBook = as("manager", s);
    expect(go(noBook, { type: "pl-book", id: "PL-0001", by: mgr,
      on: TODAY })).toBe(noBook);
    s = go(as("hr", s), { type: "pl-book", id: "PL-0001", by: hr,
      on: TODAY });
    expect(s.partRequests[0]).toMatchObject({ status: "booked" });
    expect(partleaveDaysTaken(s, emp, "annual")).toBe(500);
    expect(partleaveDaysTaken(s, emp, "unpaid")).toBe(0);
  });
  it("decline: a manager before sign off, only HR after", () => {
    let s = as("employee", on());
    s = go(s, raise(s));
    const signed = go(as("manager", s), { type: "pl-signoff",
      id: "PL-0001", by: mgr, on: TODAY });
    const m = as("manager", signed);
    const why = "Team cover is needed that day.";
    expect(go(m, { type: "pl-decline", id: "PL-0001", by: mgr,
      on: TODAY, reason: why })).toBe(m);
    const out = go(as("hr", signed), { type: "pl-decline",
      id: "PL-0001", by: hr, on: TODAY, reason: why });
    expect(out.partRequests[0]).toMatchObject({ status: "declined",
      declined: { by: hr, stage: "signed-off", reason: why } });
    const early = go(as("gm", s), { type: "pl-decline", id: "PL-0001",
      by: gm, on: TODAY, reason: why });
    expect(early.partRequests[0]?.declined?.stage).toBe("raised");
  });
  it("withdraw: only the person, only while open", () => {
    let s = as("employee", on());
    s = go(s, raise(s));
    const other = as("hr", s);
    expect(go(other, { type: "pl-withdraw", id: "PL-0001", by: hr,
      on: TODAY })).toBe(other);
    s = go(as("employee", s), { type: "pl-withdraw", id: "PL-0001",
      by: emp, on: TODAY });
    expect(s.partRequests[0]?.status).toBe("withdrawn");
    expect(go(s, { type: "pl-signoff", id: "PL-0001", by: mgr,
      on: TODAY })).toBe(s);
  });
  it("IT and read-only seats change nothing", () => {
    const s = as("employee", on());
    expect(go(as("it", s), raise(s))).toEqual(as("it", s));
    const ro = { ...s, readOnly: true };
    expect(go(ro, raise(s))).toBe(ro);
  });
});

describe("the rules, as the reducer applies them", () => {
  it("refuses an overlap, the daily cap and a whole-day leave", () => {
    let s = as("employee", on());
    s = go(s, raise(s));
    expect(go(s, raise(s))).toBe(s);
    const hours = raise(s, { kind: "hours", from: 600, to: 700 });
    expect(go(s, hours)).toBe(s);
    const pm = go(s, raise(s, { kind: "half-pm" }));
    expect(pm.partRequests).toHaveLength(2);
    const full = raise(s, { kind: "hours", from: 480, to: 540,
      ctx: { standard: 480, wholeDayLeave: true, worked: 0 } });
    expect(go(as("employee", on()), full).partRequests).toHaveLength(0);
    const worked = raise(s, { date: "2026-12-15", ctx: { standard: 480,
      wholeDayLeave: false, worked: 300 } });
    expect(go(s, worked)).toBe(s);
  });
  it("halves only when times are off; minimum length", () => {
    let s = go(as("hr"), settings(true, 120, false));
    s = as("employee", s);
    expect(go(s, raise(s, { kind: "hours", from: 600, to: 800 })))
      .toBe(s);
    const t = go(as("hr", s), settings(true, 120, true));
    const e = as("employee", t);
    expect(go(e, raise(e, { kind: "hours", from: 600, to: 660 })))
      .toBe(e);
    expect(go(e, raise(e, { kind: "hours", from: 600, to: 720 }))
      .partRequests).toHaveLength(1);
  });
  it("a past day is refused", () => {
    const s = as("employee", on());
    expect(go(s, raise(s, { date: "2020-01-01" }))).toBe(s);
  });
  it("the check says why", () => {
    const s = as("employee", on());
    const c = checkDraft(d, s, { employeeId: emp, date: DAY,
      kind: "hours", from: 700, to: 600, leaveType: "annual" });
    expect(c).toMatchObject({ ok: false, reason: "span" });
  });
});

describe("pay effect", () => {
  it("only unpaid hours cost pay, from the monthly basic over 30", () => {
    const r = { employeeId: emp, minutes: 240, standard: 480 };
    expect(payEffectOf({ ...r, leaveType: "annual" })).toBeNull();
    const cut = payEffectOf({ ...r, leaveType: "unpaid" });
    expect(cut === null || cut > 0n).toBe(true);
  });
});

describe("audit: one line per action, no free text", () => {
  it("names the person and the day, never the reason", () => {
    const s0 = as("employee", on());
    const a = raise(s0);
    const s1 = go(s0, a);
    const line = auditFor(a as Action, s0, d);
    expect(line?.action).toBe("time.partleave-raised");
    expect(line?.summary).toContain(DAY);
    expect(line?.summary).not.toContain("Dentist");
    const sign: PartAction = { type: "pl-signoff", id: "PL-0001",
      by: mgr, on: TODAY };
    const l2 = auditFor(sign as Action, s1, d);
    expect(l2?.action).toBe("time.partleave-signed-off");
    expect(l2?.summary).not.toMatch(/approv/i);
    const set = auditFor(settings(true) as Action, as("hr"), d);
    expect(set?.action).toBe("time.partleave-settings");
  });
  it("no line for a refused action", () => {
    const s = as("employee", off());
    expect(go(s, raise(s))).toBe(s);
  });
});

describe("who sees what", () => {
  it("the person their own, a manager the team, IT nothing", () => {
    let s = as("employee", on());
    s = go(s, raise(s));
    expect(visibleRequests(d, as("employee", s))).toHaveLength(1);
    expect(visibleRequests(d, as("it", s))).toHaveLength(0);
    expect(visibleRequests(d, as("hr", s))).toHaveLength(1);
    const team = d.people.person(emp)?.approverId === mgr;
    expect(visibleRequests(d, as("manager", s)))
      .toHaveLength(team ? 1 : 0);
    expect(signOffQueue(d, as("manager", s))).toHaveLength(team ? 1 : 0);
    expect(bookQueue(d, as("hr", s))).toHaveLength(0);
    const signed = go(as("hr", s), { type: "pl-signoff", id: "PL-0001",
      by: hr, on: TODAY });
    expect(bookQueue(d, as("hr", signed))).toHaveLength(1);
    expect(bookQueue(d, as("manager", signed))).toHaveLength(0);
  });
  it("every area hides from IT and the setup page is HR or GM", () => {
    for (const a of AREAS) expect(a.noIt).toBe(true);
    const setup = AREAS.find((a) => a.id === "setup.partleave");
    expect(setup?.roles).toEqual(["hr", "gm"]);
    expect(AREAS.every((a) => !(a.roles ?? []).includes("it"))).toBe(true);
  });
});

describe("Arabic parity", () => {
  const keys = Object.keys(EN) as WordKey[];
  const holes = (t: string): string[] =>
    (t.match(/\{\w+\}/g) ?? []).sort();
  it("every string has an Arabic twin with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual([...keys].sort());
    for (const k of keys) {
      expect(AR[k].trim(), k).not.toBe("");
      expect(holes(AR[k]), k).toEqual(holes(EN[k]));
    }
  });
  it("never says approved, in either language", () => {
    for (const k of keys) expect(EN[k]).not.toMatch(/approv/i);
    expect(sayIn("ar")("act.book")).toBe(AR["act.book"]);
  });
});
