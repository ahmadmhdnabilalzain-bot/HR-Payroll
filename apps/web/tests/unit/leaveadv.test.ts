import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { payApprovals } from "../../src/payfx/decisions";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import {
  ADV_START,
  capOf,
  effectsOf,
  firstMonthOf,
  isOpen,
  lastMonthOf,
  monthKeyOf,
  stateOf,
  whyNotPolicy,
  whyNotRequest,
  type AdvInput,
  type AdvPolicy,
} from "../../src/leaveadv/model";
import type { LeaveAdvAction } from "../../src/leaveadv/state";
import { waitingFor } from "../../src/leaveadv/work";
import { fxItems } from "../../src/payfx/effects";
import { buildPayFx } from "../../src/payfx/engine";
import { financeHolder } from "../../src/payrun/flow/view";

/**
 * 24cf, leave salary in advance: the limits are the client's settings,
 * the chain is the client's, the requester never signs their own, and
 * a signed-off advance becomes a pay effect the run recovers, with no
 * change to anything until someone acts.
 */
const d = buildDemoData();
const fx = buildPayFx();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = financeHolder(d);
const emp = personFor(d, "employee");
const ON = "2026-10-27T10:00:00+04:00";
const NEXT = "2026-11";

const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [] });
const asGm = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "gm",
  meId: null, seatGrants: [] });
const asFin = (s: DemoState = INITIAL): DemoState => ({ ...s,
  role: "employee", meId: fin, seatGrants: ["finance_officer"] });
const asEmp = (s: DemoState = INITIAL): DemoState => ({ ...s,
  role: "employee", meId: null, seatGrants: [] });
const go = (s: DemoState, a: LeaveAdvAction): DemoState =>
  reduce(s, a as Action);

const input: AdvInput = { employeeId: emp, from: "2026-12-20",
  to: "2027-01-05", amount: 500_000, months: 2, reason: "Family trip" };
const send = (i: AdvInput = input, by = emp, basic = 1_000_000):
  LeaveAdvAction => ({ type: "la-send", input: i, basic, openLoan: false,
  nextRun: NEXT, by, on: ON });
const sign = (by: string, id = "LA-0001"): LeaveAdvAction =>
  ({ type: "la-sign", id, by, on: ON });

/** Sent by the employee, then checked by HR and Finance and signed off. */
function signedOff(): DemoState {
  let s = go(asEmp(), send());
  s = go(asHr(s), sign(hr));
  s = go(asFin(s), sign(fin));
  return go(asGm(s), sign(gm));
}

describe("the client's limits", () => {
  const p: AdvPolicy = { ...ADV_START };
  it("works the cap from the client's two limits", () => {
    expect(capOf({ maxPctBasic: 100, maxAmount: 0 }, 1_000_000))
      .toBe(1_000_000);
    expect(capOf({ maxPctBasic: 50, maxAmount: 0 }, 1_000_000))
      .toBe(500_000);
    expect(capOf({ maxPctBasic: 0, maxAmount: 300_000 }, 1_000_000))
      .toBe(300_000);
    expect(capOf({ maxPctBasic: 100, maxAmount: 300_000 }, 1_000_000))
      .toBe(300_000);
    expect(capOf({ maxPctBasic: 0, maxAmount: 0 }, 1_000_000)).toBe(0);
  });

  const ctx = { today: "2026-10-27", cap: 1_000_000, openOne: false,
    openLoan: false, nextRun: NEXT };
  it("refuses what the client's settings refuse, and says why", () => {
    expect(whyNotRequest(input, p, ctx)).toBeNull();
    expect(whyNotRequest({ ...input, amount: 0 }, p, ctx))
      .toBe("bad-amount");
    expect(whyNotRequest({ ...input, amount: 1.5 }, p, ctx))
      .toBe("bad-amount");
    expect(whyNotRequest({ ...input, amount: 1_000_001 }, p, ctx))
      .toBe("over-cap");
    expect(whyNotRequest({ ...input, to: "2026-12-01" }, p, ctx))
      .toBe("bad-dates");
    expect(whyNotRequest({ ...input, from: "2026-11-05" }, p, ctx))
      .toBe("short-notice");
    expect(whyNotRequest({ ...input, months: 4 }, p, ctx))
      .toBe("bad-months");
    expect(whyNotRequest(input, p, { ...ctx, openOne: true }))
      .toBe("open-one");
    expect(whyNotRequest(input, p, { ...ctx, openLoan: true }))
      .toBe("open-loan");
  });

  it("moves with the client's settings, not with a fixed number", () => {
    const tight = { ...p, minNoticeDays: 90, maxRecoveryMonths: 1 };
    expect(whyNotRequest(input, tight, ctx)).toBe("short-notice");
    const loose = { ...p, minNoticeDays: 0, maxRecoveryMonths: 12,
      blockIfLoan: false };
    expect(whyNotRequest({ ...input, from: "2026-10-28", months: 12 },
      loose, { ...ctx, openLoan: true })).toBeNull();
  });

  it("checks the settings themselves", () => {
    expect(whyNotPolicy(p)).toBeNull();
    expect(whyNotPolicy({ ...p, maxPctBasic: -1 })).toBe("bad-pct");
    expect(whyNotPolicy({ ...p, maxAmount: 1.5 })).toBe("bad-amount");
    expect(whyNotPolicy({ ...p, minNoticeDays: 400 })).toBe("bad-notice");
    expect(whyNotPolicy({ ...p, maxRecoveryMonths: 0 })).toBe("bad-months");
    expect(whyNotPolicy({ ...p, chain: "x" as never })).toBe("bad-chain");
    expect(whyNotPolicy({ ...p, recovery: "x" as never }))
      .toBe("bad-recovery");
  });

  it("starts recovery in a later run than the one being prepared", () => {
    expect(firstMonthOf({ recovery: "after-return" }, "2027-01-05", NEXT))
      .toBe("2027-01");
    expect(firstMonthOf({ recovery: "after-return" }, "2026-11-05", NEXT))
      .toBe(NEXT);
    expect(firstMonthOf({ recovery: "next-run" }, "2027-01-05", NEXT))
      .toBe(NEXT);
    expect(monthKeyOf("November 2026")).toBe("2026-11");
    expect(monthKeyOf("Smarch 2026")).toBe("");
  });
});

describe("the request and its chain", () => {
  it("is sent by the person for themselves, with the chain frozen", () => {
    const s = go(asEmp(), send());
    const a = s.leaveAdv.items[0]!;
    expect(a.id).toBe("LA-0001");
    expect(a.chain).toBe(ADV_START.chain);
    expect(a.cap).toBe(1_000_000);
    expect(a.firstMonth).toBe("2027-01");
    expect(stateOf(a)).toBe("waiting");
    // Someone else cannot ask in a person's name; IT and the board
    // cannot ask at all.
    expect(go(asEmp(), send(input, hr)).leaveAdv.items).toHaveLength(0);
    expect(go({ ...asEmp(), role: "it" }, send()).leaveAdv.items)
      .toHaveLength(0);
    expect(go({ ...asEmp(), readOnly: true }, send()).leaveAdv.items)
      .toHaveLength(0);
  });

  it("refuses a request over the limit, and a second open one", () => {
    expect(go(asEmp(), send({ ...input, amount: 1_000_001 })).leaveAdv
      .items).toHaveLength(0);
    const s = go(asEmp(), send());
    expect(go(s, send()).leaveAdv.items).toHaveLength(1);
  });

  it("signs in order, by the right seat, never by the requester", () => {
    const s = go(asEmp(), send());
    // The General Manager cannot sign first; Finance cannot either.
    expect(go(asGm(s), sign(gm)).leaveAdv.items[0]!.signs[0]).toBeNull();
    expect(go(asFin(s), sign(fin)).leaveAdv.items[0]!.signs[0]).toBeNull();
    const a = go(asHr(s), sign(hr));
    expect(a.leaveAdv.items[0]!.signs[0]?.by).toBe(hr);
    // The same person does not take two steps.
    expect(go(asHr(a), sign(hr)).leaveAdv.items[0]!.signs[1]).toBeNull();
    // The person asking, even as HR, never signs their own.
    const own = go(asHr(), send({ ...input, employeeId: hr }, hr));
    expect(go(asHr(own), sign(hr)).leaveAdv.items[0]!.signs[0])
      .toBeNull();
  });

  it("is signed off by the whole chain, and taken back one step at a "
    + "time by the person who took it", () => {
    const done = signedOff();
    expect(stateOf(done.leaveAdv.items[0]!)).toBe("signed-off");
    expect(go(asHr(done), { type: "la-undo", id: "LA-0001", by: hr })
      .leaveAdv.items[0]!.signs[0]).not.toBeNull();
    const back = go(asGm(done), { type: "la-undo", id: "LA-0001", by: gm });
    expect(stateOf(back.leaveAdv.items[0]!)).toBe("waiting");
  });

  it("follows the chain the client set when it was sent", () => {
    const set = go(asGm(), { type: "la-policy", by: gm, on: ON,
      policy: { ...ADV_START, chain: "hr-gm" } });
    let s = go(asEmp(set), send());
    expect(s.leaveAdv.items[0]!.signs).toHaveLength(2);
    s = go(asHr(s), sign(hr));
    s = go(asGm(s), sign(gm));
    expect(stateOf(s.leaveAdv.items[0]!)).toBe("signed-off");
    // A later change does not move a request already sent.
    const first = go(asEmp(), send());
    const later = go(asGm(first), { type: "la-policy", by: gm, on: ON,
      policy: { ...ADV_START, chain: "hr-gm" } });
    expect(later.leaveAdv.items[0]!.signs).toHaveLength(3);
  });

  it("is declined with a reason, and withdrawn by the person", () => {
    const s = go(asEmp(), send());
    expect(go(asHr(s), { type: "la-decline", id: "LA-0001", by: hr,
      on: ON, reason: "x" }).leaveAdv.items[0]!.declined).toBeNull();
    const d1 = go(asHr(s), { type: "la-decline", id: "LA-0001", by: hr,
      on: ON, reason: "Too close to the run" });
    expect(stateOf(d1.leaveAdv.items[0]!)).toBe("declined");
    expect(go(asHr(s), { type: "la-withdraw", id: "LA-0001", by: hr,
      on: ON }).leaveAdv.items[0]!.withdrawn).toBeNull();
    const w = go(asEmp(s), { type: "la-withdraw", id: "LA-0001", by: emp,
      on: ON });
    expect(stateOf(w.leaveAdv.items[0]!)).toBe("withdrawn");
  });

  it("is paid only after sign-off, by HR or Finance, and then fixed", () => {
    const paid = (s: DemoState, by: string): LeaveAdvAction =>
      ({ type: "la-paid", id: "LA-0001", by, on: ON, ref: "REF-9" });
    const waiting = go(asEmp(), send());
    expect(go(asHr(waiting), paid(waiting, hr)).leaveAdv.items[0]!.paid)
      .toBeNull();
    const done = signedOff();
    expect(go(asGm(done), paid(done, gm)).leaveAdv.items[0]!.paid)
      .toBeNull();
    const p = go(asFin(done), paid(done, fin));
    expect(stateOf(p.leaveAdv.items[0]!)).toBe("paid");
    // Nothing is taken back once it is paid.
    expect(go(asGm(p), { type: "la-undo", id: "LA-0001", by: gm })
      .leaveAdv.items[0]!.signs[2]).not.toBeNull();
  });

  it("is changed in its limits by the General Manager only", () => {
    const set: LeaveAdvAction = { type: "la-policy", by: hr, on: ON,
      policy: { ...ADV_START, maxPctBasic: 50 } };
    expect(go(asHr(), set).leaveAdv.policy.maxPctBasic).toBe(100);
    const s = go(asGm(), { ...set, by: gm });
    expect(s.leaveAdv.policy.maxPctBasic).toBe(50);
    expect(s.leaveAdv.log).toHaveLength(1);
    expect(go(asGm(), { ...set, by: gm, policy: { ...ADV_START,
      maxRecoveryMonths: 0 } }).leaveAdv.policy)
      .toEqual(ADV_START);
  });
});

describe("what waits, and what is written", () => {
  it("lists the next step for the right seat only", () => {
    const s = go(asEmp(), send());
    expect(waitingFor(asHr(s), hr)).toHaveLength(1);
    expect(waitingFor(asGm(s), gm)).toHaveLength(0);
    expect(waitingFor(asFin(s), fin)).toHaveLength(0);
    expect(waitingFor(asEmp(s), emp)).toHaveLength(0);
    const hrDone = go(asHr(s), sign(hr));
    expect(waitingFor(asFin(hrDone), fin)).toHaveLength(1);
  });

  it("writes audit lines without an amount or a date", () => {
    const s = asEmp();
    const line = auditFor(send() as Action, s, d);
    expect(line?.summary).toContain("LA-0001");
    expect(line?.summary).not.toMatch(/\d{4}-|5000|500000|50,000/);
    const paid = auditFor({ type: "la-paid", id: "LA-0001", by: hr,
      on: ON, ref: "SECRET-77" } as Action, signedOff(), d);
    expect(paid?.summary).toContain("not part of the payroll");
    expect(paid?.summary).not.toContain("SECRET-77");
  });
});

describe("the pay effect", () => {
  it("is nothing until someone acts", () => {
    expect(fxItems(INITIAL, fx.ctx).filter((i) =>
      i.label.startsWith("Leave"))).toEqual([]);
    // A request is its own chain: no approval item, no Home decision.
    expect(payApprovals(d, signedOff())).toEqual(payApprovals(d, INITIAL));
    expect(waitingFor(INITIAL, hr)).toEqual([]);
  });

  it("starts from a demo where the employee has no loan to block", () => {
    const pay = buildPayView();
    expect(pay.loans.filter((l) => l.employeeId === emp &&
      l.status !== "closed")).toEqual([]);
    expect(INITIAL.payRequests.filter((r) => r.employeeId === emp))
      .toEqual([]);
  });

  it("stops blocking a new request once the last month has passed", () => {
    const done = signedOff();
    const paid = go(asFin(done), { type: "la-paid", id: "LA-0001",
      by: fin, on: ON, ref: "REF-9" });
    const a = paid.leaveAdv.items[0]!;
    expect(lastMonthOf(a)).toBe("2027-02");
    expect(isOpen(a, "2027-02")).toBe(true);
    expect(isOpen(a, "2027-03")).toBe(false);
    expect(lastMonthOf({ firstMonth: "2026-12", months: 3 }))
      .toBe("2027-02");
  });

  it("appears only once signed off, in the month the policy names", () => {
    const waiting = go(asEmp(), send());
    expect(effectsOf(waiting.leaveAdv.items, "2027-01")).toEqual([]);
    const done = signedOff();
    expect(effectsOf(done.leaveAdv.items, "2026-11")).toEqual([]);
    const e = effectsOf(done.leaveAdv.items, "2027-01");
    expect(e).toHaveLength(1);
    expect(e[0]!.instalment).toBe(fils(250_000n));
    expect(e[0]!.months).toBe(2);
  });

  it("reaches the next run as an advance and leaves the base alone", () => {
    const next = go(asGm(), { type: "la-policy", by: gm, on: ON,
      policy: { ...ADV_START, recovery: "next-run" } });
    let s = go(asEmp(next), send());
    s = go(asHr(s), sign(hr));
    s = go(asFin(s), sign(fin));
    s = go(asGm(s), sign(gm));
    const items = fxItems(s, fx.ctx);
    const mine = items.filter((i) => i.label.startsWith("Leave"));
    expect(mine).toHaveLength(1);
    expect(mine[0]!.kind).toBe("advance");
    expect(mine[0]!.direction).toBe("take");
    const none = fx.nextRun(fxItems(INITIAL, fx.ctx));
    const run = fx.nextRun(items);
    expect(none.people).toHaveLength(0);
    const person = run.people.find((p) => p.employeeId === emp)!;
    // The base payslip is what the engine gives with no effect at all.
    const probe = fx.nextRun([{ id: "probe", kind: "claim",
      employeeId: emp, label: "", amount: fils(0n), direction: "pay",
      wage: false, months: null, principal: null, href: "" }])
      .people[0]!;
    expect(person.baseNet).toBe(probe.baseNet);
    expect(person.lines).toHaveLength(1);
    // The run takes back what the deduction limits allow; the rest is
    // deferred, never lost.
    const line = person.lines[0]!;
    expect(line.requested).toBe(fils(250_000n));
    expect(line.amount - 0n + -line.deferred).toBeLessThanOrEqual(0n);
    expect(person.net).toBe(fils(person.baseNet + line.amount));
    expect(run.payments).toBe(fils(0n));
  });
});
