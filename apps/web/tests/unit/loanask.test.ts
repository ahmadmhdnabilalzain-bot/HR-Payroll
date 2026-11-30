import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { accruedOn } from "../../src/gratacc/ledger";
import { limitExplain } from "../../src/loanask/explain";
import {
  LOAN_START,
  effectsOf,
  isOpen,
  limitOf,
  stateOf,
  whyNotPolicy,
  whyNotRequest,
  type LoanInput,
} from "../../src/loanask/model";
import type { LoanAskAction } from "../../src/loanask/state";
import { waitingFor, loanAskNotes, loanAskTasks }
  from "../../src/loanask/work";
import { AR, EN, sayIn } from "../../src/loanask/words";
import { fxItems } from "../../src/payfx/effects";
import { buildPayFx } from "../../src/payfx/engine";
import { financeHolder } from "../../src/payrun/flow/view";

/**
 * 24da row 30: a loan asked for from the portal. The limit is the
 * company's policy on the engine's accrued gratuity; the chain is the
 * client's; the person never signs their own; a signed-off loan is a
 * pay effect the next run recovers; nothing moves until someone acts.
 */
const d = buildDemoData();
const fx = buildPayFx();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = financeHolder(d);
const emp = personFor(d, "employee");
const ON = "2026-10-27T10:00:00+04:00";
const NEXT = "2026-11";
const ACCRUED = 4_000_000;

const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [] });
const asGm = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "gm",
  meId: null, seatGrants: [] });
const asFin = (s: DemoState = INITIAL): DemoState => ({ ...s,
  role: "employee", meId: fin, seatGrants: ["finance_officer"] });
const asEmp = (s: DemoState = INITIAL): DemoState => ({ ...s,
  role: "employee", meId: null, seatGrants: [] });
const go = (s: DemoState, a: LoanAskAction): DemoState =>
  reduce(s, a as Action);

const input: LoanInput = { employeeId: emp, amount: 1_000_000,
  months: 4, reason: "Car repair" };
const send = (i: LoanInput = input, accrued: number | null = ACCRUED,
  by = emp): LoanAskAction => ({ type: "lr-send", input: i, accrued,
  openLoan: false, nextRun: NEXT, by, on: ON });
const sign = (by: string, id = "LR-0001"): LoanAskAction =>
  ({ type: "lr-sign", id, by, on: ON });

function signedOff(): DemoState {
  let s = go(asEmp(), send());
  s = go(asHr(s), sign(hr));
  s = go(asFin(s), sign(fin));
  return go(asGm(s), sign(gm));
}

describe("the loan limit", () => {
  it("is the policy's share of the accrued gratuity", () => {
    expect(limitOf(LOAN_START, ACCRUED).limit).toBe(2_000_000);
    expect(limitOf({ ...LOAN_START, maxAmount: 500_000 }, ACCRUED).limit)
      .toBe(500_000);
  });

  it("is not computed with nothing accrued and no fixed most", () => {
    expect(limitOf(LOAN_START, null).limit).toBeNull();
    expect(whyNotRequest(input, LOAN_START, { limit: null, openOne: false,
      openLoan: false })).toBe("no-limit");
  });

  it("the accrued figure is the engine's, by the report's function", () => {
    const g = accruedOn(d, INITIAL, emp, "2026-10-27");
    expect(g.accrued === null || g.accrued > 0n).toBe(true);
    expect(typeof g.outcome).toBe("string");
  });

  it("refuses an amount over the limit, bad months, an open one", () => {
    const c = { limit: 2_000_000, openOne: false, openLoan: false };
    expect(whyNotRequest({ ...input, amount: 2_000_001 }, LOAN_START, c))
      .toBe("over-limit");
    expect(whyNotRequest({ ...input, months: 13 }, LOAN_START, c))
      .toBe("bad-months");
    expect(whyNotRequest(input, LOAN_START, { ...c, openOne: true }))
      .toBe("open-one");
    expect(whyNotRequest(input, LOAN_START, { ...c, openLoan: true }))
      .toBe("open-loan");
    expect(whyNotRequest(input, LOAN_START, c)).toBeNull();
  });

  it("a policy outside its bounds is refused by name", () => {
    expect(whyNotPolicy({ ...LOAN_START, pctOfGratuity: 101 }))
      .toBe("bad-pct");
    expect(whyNotPolicy({ ...LOAN_START, maxMonths: 0 })).toBe("bad-months");
    expect(whyNotPolicy(LOAN_START)).toBeNull();
  });

  it("explains the limit within the explain contract", () => {
    const say = sayIn("en");
    for (const accrued of [ACCRUED, null]) {
      const l = limitOf(LOAN_START, accrued);
      expect(contractProblems(limitExplain({ policy: LOAN_START, accrued,
        limit: l.limit, basis: l.basis, date: "27 Oct", name: "A",
        say }))).toEqual([]);
    }
  });
});

describe("the chain", () => {
  it("nothing exists in the untouched demo", () => {
    expect(INITIAL.loanAsk.items).toEqual([]);
    expect(waitingFor(asHr(), hr)).toEqual([]);
    expect(loanAskTasks(d, asHr())).toEqual([]);
  });

  it("an over-limit request, or one for someone else, never lands", () => {
    expect(go(asEmp(), send({ ...input, amount: 2_000_001 })).loanAsk
      .items).toHaveLength(0);
    expect(go(asEmp(), send(input, ACCRUED, hr)).loanAsk.items)
      .toHaveLength(0);
    expect(go(asEmp(), send(input, null)).loanAsk.items).toHaveLength(0);
    expect(go({ ...asEmp(), role: "it" }, send()).loanAsk.items)
      .toHaveLength(0);
  });

  it("HR checks, Finance checks, the General Manager signs off", () => {
    let s = go(asEmp(), send());
    expect(s.loanAsk.items[0]!.limit).toBe(2_000_000);
    expect(waitingFor(asHr(s), hr).map((x) => x.id)).toEqual(["LR-0001"]);
    expect(go(asGm(s), sign(gm)).loanAsk.items[0]!.signs[0]).toBeNull();
    s = go(asHr(s), sign(hr));
    s = go(asFin(s), sign(fin));
    s = go(asGm(s), sign(gm));
    expect(stateOf(s.loanAsk.items[0]!)).toBe("signed-off");
    expect(loanAskNotes(d, asEmp(s)).length).toBeGreaterThan(0);
  });

  it("the person cannot sign their own; they may withdraw before", () => {
    const s = go(asEmp(), send());
    const own = go(asHr(s), sign(emp));
    expect(own.loanAsk.items[0]!.signs[0]).toBeNull();
    const w = go(asEmp(s), { type: "lr-withdraw", id: "LR-0001", by: emp,
      on: ON });
    expect(stateOf(w.loanAsk.items[0]!)).toBe("withdrawn");
  });

  it("a decline needs a reason; the step can be taken back", () => {
    const s = go(asEmp(), send());
    const x = go(asHr(s), { type: "lr-decline", id: "LR-0001", by: hr,
      on: ON, reason: "" });
    expect(stateOf(x.loanAsk.items[0]!)).toBe("waiting");
    const y = go(asHr(s), { type: "lr-decline", id: "LR-0001", by: hr,
      on: ON, reason: "Over budget" });
    expect(stateOf(y.loanAsk.items[0]!)).toBe("declined");
    const z = go(asHr(y), { type: "lr-undo", id: "LR-0001", by: hr });
    expect(stateOf(z.loanAsk.items[0]!)).toBe("waiting");
  });

  it("signed off: a pay effect the next run recovers; then paid", () => {
    const s = signedOff();
    const e = effectsOf(s.loanAsk.items, NEXT);
    expect(e).toHaveLength(1);
    expect(e[0]!.instalment).toBe(250_000n);
    const items = fxItems(s, fx.ctx).filter((i) => i.id === "LR-0001");
    expect(items[0]?.kind).toBe("loan");
    expect(fxItems(INITIAL, fx.ctx).some((i) => i.id === "LR-0001"))
      .toBe(false);
    const p = go(asHr(s), { type: "lr-paid", id: "LR-0001", by: hr,
      on: ON, ref: "TRX-1" });
    expect(stateOf(p.loanAsk.items[0]!)).toBe("paid");
    expect(isOpen(p.loanAsk.items[0]!, NEXT)).toBe(true);
  });

  it("only the General Manager sets the policy", () => {
    const p = { ...LOAN_START, pctOfGratuity: 25 };
    const act: LoanAskAction = { type: "lr-policy", policy: p, by: hr,
      on: ON };
    expect(go(asHr(), act).loanAsk.policy.pctOfGratuity).toBe(50);
    expect(go(asGm(), { ...act, by: gm }).loanAsk.policy.pctOfGratuity)
      .toBe(25);
  });

  it("every step writes an audit line with no amount", () => {
    const e = auditFor(send() as Action, asEmp(), d)!;
    expect(e.action).toBe("pay.loan-request-sent");
    expect(e.summary).not.toMatch(/\d{1,3},\d{3}|AED|\d{5,}/);
    const s = go(asEmp(), send());
    expect(auditFor(sign(hr) as Action, asHr(s), d)!.action)
      .toBe("pay.loan-request-signed");
  });
});

describe("the words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();

  it("English and Arabic for every key, with the same holes", () => {
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
      expect([k, /[؀-ۿ]/.test(AR[k])]).toEqual([k, true]);
    }
  });

  it("no 'approved', no legal or compliance claim", () => {
    const all = Object.values(EN).join("\n");
    expect(all).not.toMatch(/\bapprov|compliant|certified|lawful|keka/i);
  });
});
