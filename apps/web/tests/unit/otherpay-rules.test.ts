import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { inboxNotes, inboxTasks } from "../../src/home/inbox/model";
import { buildLedger } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { mayView, seesNames } from "../../src/otherpay/access";
import { otherPostings } from "../../src/otherpay/events";
import {
  stateOf,
  whyNotInput,
  type OtherInput,
} from "../../src/otherpay/model";
import type { OtherAction } from "../../src/otherpay/state";
import { waitingFor } from "../../src/otherpay/work";
import { GRANTS } from "../../src/nav/seats";
import { financeHolder } from "../../src/payrun/flow/view";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d = src.at({});
const run = runApprovalId(d)!;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = financeHolder(d);
const jose = personFor(d, "employee");
const on = "2026-10-27T10:05:00+04:00";

const asHr = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "hr",
  meId: null, seatGrants: [] });
const asGm = (s: DemoState = INITIAL): DemoState => ({ ...s, role: "gm",
  meId: null, seatGrants: [] });
const asFin = (s: DemoState = INITIAL): DemoState => ({ ...s,
  role: "employee", meId: fin, seatGrants: ["finance_officer"] });

function go(s: DemoState, a: OtherAction | Action): DemoState {
  const next = reduce(s, a as Action);
  const e = next === s ? null : auditFor(a as Action, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}
const bonus: OtherInput = { type: "bonus", payee: jose, amount: 1_500_000,
  note: "Q3 delivery bonus", runMonth: null, line: null, rect: null };
const save = (input: OtherInput = bonus, id = ""): OtherAction =>
  ({ type: "op-save", id, input, by: hr, on });
const send = (id = "OP-0001"): OtherAction =>
  ({ type: "op-send", id, by: hr, on });
const sign = (by: string, id = "OP-0001"): OtherAction =>
  ({ type: "op-sign", id, by, on });
const paidAct = (by = hr, ref = "REF-77", id = "OP-0001"): OtherAction =>
  ({ type: "op-paid", id, by, on, ref });

/** A bonus signed all the way through. */
function signed(): DemoState {
  let s = go(asHr(), save());
  s = go(asHr(s), send());
  s = go(asFin(s), sign(fin));
  return go(asGm(s), sign(gm));
}

describe("an Other payment is not a payroll", () => {
  it("is drafted by HR only, with a sensible amount, person and reason", () => {
    expect(reduce(asGm(), save() as Action).otherPay.items).toEqual([]);
    expect(reduce(asFin(), save() as Action).otherPay.items).toEqual([]);
    for (const bad of [{ amount: 0 }, { amount: -5 }, { amount: 1.5 },
      { amount: 2_000_000_000_000 }, { payee: "" }, { note: "ab" }]) {
      expect(reduce(asHr(), save({ ...bonus, ...bad }) as Action)
        .otherPay.items).toEqual([]);
    }
    const s = go(asHr(), save());
    expect(s.otherPay.items[0]?.id).toBe("OP-0001");
    expect(stateOf(s.otherPay.items[0]!)).toBe("draft");
    expect(s.auditAdded.at(-1)?.action).toBe("pay.other-drafted");
  });

  it("goes HR, Finance, the General Manager, then is paid", () => {
    let s = go(asHr(), save());
    expect(reduce(asFin(s), sign(fin) as Action)).toEqual(asFin(s));
    s = go(asHr(s), send());
    expect(stateOf(s.otherPay.items[0]!)).toBe("waiting");
    // Out of order and wrong seat are refused.
    expect(reduce(asGm(s), sign(gm) as Action)).toEqual(asGm(s));
    expect(reduce(asHr(s), sign(hr) as Action)).toEqual(asHr(s));
    s = go(asFin(s), sign(fin));
    s = go(asGm(s), sign(gm));
    expect(stateOf(s.otherPay.items[0]!)).toBe("signed-off");
    expect(reduce(asGm(s), paidAct(gm) as Action)).toEqual(asGm(s));
    expect(reduce(asHr(s), paidAct(hr, " ") as Action)).toEqual(asHr(s));
    s = go(asHr(s), paidAct());
    expect(stateOf(s.otherPay.items[0]!)).toBe("paid");
    expect(s.otherPay.items[0]?.paid?.ref).toBe("REF-77");
    expect(s.auditAdded.map((a) => a.action)).toEqual(["pay.other-drafted",
      "pay.other-sent", "pay.other-signed", "pay.other-signed",
      "pay.other-paid"]);
  });

  it("takes back a step only by its owner, never after it is paid", () => {
    let s = go(asHr(), save());
    s = go(asHr(s), send());
    s = go(asFin(s), sign(fin));
    expect(reduce(asHr(s), { type: "op-undo", id: "OP-0001", by: hr } as
      Action)).toEqual(asHr(s));
    expect(reduce(asGm(s), { type: "op-undo", id: "OP-0001", by: gm } as
      Action)).toEqual(asGm(s));
    s = go(asFin(s), { type: "op-undo", id: "OP-0001", by: fin });
    expect(s.otherPay.items[0]?.signs[1]).toBeNull();
    const done = go(asHr(signed()), paidAct());
    expect(reduce(asGm(done), { type: "op-undo", id: "OP-0001", by: gm } as
      Action)).toEqual(asGm(done));
  });

  it("is declined with a reason, and the decline is taken back", () => {
    let s = go(asHr(), save());
    s = go(asHr(s), send());
    const dec = (reason: string): OtherAction => ({ type: "op-decline",
      id: "OP-0001", by: fin, on, reason });
    expect(reduce(asFin(s), dec("no") as Action)).toEqual(asFin(s));
    s = go(asFin(s), dec("Not in the plan"));
    expect(stateOf(s.otherPay.items[0]!)).toBe("declined");
    expect(reduce(asGm(s), sign(gm) as Action)).toEqual(asGm(s));
    s = go(asFin(s), { type: "op-undo", id: "OP-0001", by: fin });
    expect(stateOf(s.otherPay.items[0]!)).toBe("waiting");
  });

  it("follows the chain it was sent under, even if the setting moves", () => {
    let s = go(asGm(), { type: "rf-chain", which: "other", chain: "hr-gm",
      run, by: gm, on } as Action);
    s = go(asHr(s), save());
    s = go(asHr(s), send());
    expect(s.otherPay.items[0]?.chain).toBe("hr-gm");
    s = go(asGm(s), { type: "rf-chain", which: "other",
      chain: "hr-finance-gm", run, by: gm, on } as Action);
    expect(s.otherPay.items[0]?.chain).toBe("hr-gm");
    s = go(asGm(s), sign(gm));
    expect(stateOf(s.otherPay.items[0]!)).toBe("signed-off");
  });

  it("never changes the month's payroll, its journal or its figures", () => {
    const before = buildLedger(sourcesOf(src.at({}), asGm(go(asGm(), {
      type: "decide", id: run, verdict: "approve" } as Action)), x, pay));
    const s = go(asHr(signed()), paidAct());
    const after = buildLedger(sourcesOf(src.at({}), asGm(go(s, {
      type: "decide", id: run, verdict: "approve" } as Action)), x, pay));
    const pr = (l: typeof before) => l.journals.find((j) =>
      j.id === "auto:pay-run:2026-10");
    expect(pr(after)).toEqual(pr(before));
    const h = d.headline();
    expect(String(h.netTotalFils)).toBe("93373094");
    expect(String(h.sifTotalFils)).toBe("90843094");
    expect(after.journals.filter((j) => j.source === "other-payment")
      .map((j) => j.number)).toEqual(["OP-0001", "OP-0002"]);
    expect(after.exceptions).toEqual([]);
  });
});

describe("a rectification links to the run and a reason", () => {
  const result = (s: DemoState): DemoState => {
    let t = go(asGm(), { type: "decide", id: run, verdict: "approve" } as
      Action);
    t = go(asHr(t), { type: "rf-issue", run, by: hr, on, name: "F.sif",
      people: 2, total: 400, blockers: [fin, gm] } as Action);
    t = go(asHr(t), { type: "rf-submit", by: hr, on, via: "email",
      ref: "R1" } as Action);
    return go(asHr(t), { type: "rf-result", by: hr, on, source: "typed",
      lines: [{ line: 5, name: "Jose", fils: 250_000, status: "rejected",
        why: "Account closed" }, { line: 6, name: "Ann", fils: 150_000,
        status: "paid", why: "" }] } as Action);
  };
  const rect: OtherInput = { type: "rectification", payee: jose,
    amount: 250_000, note: "Returned: new account", runMonth: "2026-10",
    line: 5, rect: "rejected-line" };

  it("is only for a run whose file is issued", () => {
    const before = go(asHr(), save({ ...rect, rect: "pay-error",
      line: null }));
    expect(before.otherPay.items).toEqual([]);
    expect(whyNotInput(rect, [{ line: 5, fils: 250_000 }], [], "", false))
      .toBe("run-not-issued");
    const issued = go(asHr(result(INITIAL)), save({ ...rect,
      rect: "pay-error", line: null }));
    expect(issued.otherPay.items).toHaveLength(1);
  });

  it("needs the run, the reason, and a returned line's own amount", () => {
    const s = result(INITIAL);
    expect(whyNotInput(rect, [{ line: 5, fils: 250_000 }], [], ""))
      .toBeNull();
    expect(whyNotInput({ ...rect, runMonth: null }, [], [], ""))
      .toBe("need-run");
    expect(whyNotInput({ ...rect, rect: null }, [], [], ""))
      .toBe("need-reason-kind");
    expect(whyNotInput({ ...rect, line: null }, [], [], ""))
      .toBe("need-line");
    expect(whyNotInput(rect, [], [], "")).toBe("line-not-rejected");
    expect(whyNotInput({ ...rect, amount: 1 }, [{ line: 5, fils: 250_000 }],
      [], "")).toBe("line-amount");
    expect(reduce(asHr(INITIAL), save(rect) as Action).otherPay.items)
      .toEqual([]);
    const ok = go(asHr(s), save(rect));
    expect(ok.otherPay.items[0]?.line).toBe(5);
    // One live rectification per returned line.
    expect(reduce(asHr(ok), save(rect) as Action).otherPay.items)
      .toHaveLength(1);
  });

  it("posts only from what the run already owes, never an expense", () => {
    let s = go(asHr(result(INITIAL)), save(rect));
    s = go(asHr(s), send());
    s = go(asFin(s), sign(fin));
    s = go(asGm(s), sign(gm));
    expect(otherPostings(s.otherPay)).toEqual([]);
    s = go(asHr(s), paidAct());
    const ev = otherPostings(s.otherPay);
    expect(ev).toHaveLength(1);
    expect(ev[0]?.lines.map((l) => l.account)).toEqual(["2110", "1090"]);
  });
});

describe("the entries are balanced", () => {
  it("property: every posting balances, whatever the amount and type", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 900_000_000 }),
      fc.constantFrom("bonus", "commission", "reimbursement"), (n, type) => {
        let s = go(asHr(), save({ ...bonus, amount: n, type }));
        s = go(asHr(s), send());
        s = go(asFin(s), sign(fin));
        s = go(asGm(s), sign(gm));
        s = go(asHr(s), paidAct());
        const ev = otherPostings(s.otherPay);
        expect(ev).toHaveLength(2);
        for (const e of ev) {
          const dr = e.lines.reduce((a, l) => a + l.debit, 0n);
          const cr = e.lines.reduce((a, l) => a + l.credit, 0n);
          expect(dr).toBe(cr);
          expect(dr).toBe(BigInt(n));
        }
      }), { numRuns: 25 });
  });

  it("is derived: taking a step back removes its entry", () => {
    const s = signed();
    expect(otherPostings(s.otherPay)).toHaveLength(1);
    const back = go(asGm(s), { type: "op-undo", id: "OP-0001", by: gm });
    expect(otherPostings(back.otherPay)).toEqual([]);
  });
});

describe("who sees what, and what Home says", () => {
  it("opens for HR, the GM and the Finance seat; not for others", () => {
    expect(mayView(asHr())).toBe(true);
    expect(mayView(asGm())).toBe(true);
    expect(mayView(asFin())).toBe(true);
    for (const role of ["it", "manager", "employee"] as const) {
      expect(mayView({ ...INITIAL, role })).toBe(false);
    }
    expect(mayView({ ...asGm(), readOnly: true })).toBe(false);
    expect(seesNames(asFin())).toBe(false);
    expect(seesNames(asHr())).toBe(true);
    const g = GRANTS.find((y) => y.id === "finance_officer")!;
    expect(g.areas).toContain("otherpay.list");
    expect(g.areas).toContain("pay.check");
  });

  it("gives the next person a To-do and the maker a bell note", () => {
    let s = go(asHr(), save());
    s = go(asHr(s), send());
    expect(waitingFor(asFin(s), fin)).toHaveLength(1);
    expect(waitingFor(asGm(s), gm)).toHaveLength(0);
    const t = inboxTasks(d, asFin(s)).filter((y) => /^op-task/.test(y.id));
    expect(t).toHaveLength(1);
    expect(t[0]?.title).toContain("not a payroll");
    s = go(asFin(s), sign(fin));
    expect(waitingFor(asGm(s), gm)).toHaveLength(1);
    s = go(asGm(s), sign(gm));
    const n = inboxNotes(d, asHr(s)).filter((y) => /^op-note/.test(y.id));
    expect(n).toHaveLength(1);
    expect(waitingFor(asHr(s), hr)).toHaveLength(1);
  });

  it("writes audit lines without an amount, a name or a reference", () => {
    const s = go(asHr(signed()), paidAct());
    for (const a of s.auditAdded) {
      expect(a.summary).not.toMatch(/\d,\d{3}|REF-77|AED/);
      expect(a.summary).not.toContain("Q3 delivery");
    }
    expect(s.auditAdded.every((a) => /not a payroll/i.test(
      a.subject.label) || a.action.startsWith("pay.other"))).toBe(true);
  });
});
