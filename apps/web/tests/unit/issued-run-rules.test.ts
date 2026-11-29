import { describe, expect, it } from "vitest";
import { waitingCount } from "../../src/demo/approvals";
import { buildDemoSource } from "../../src/demo/data/adapter";
import {
  accountsToFix,
  approvalBlockedBy,
  heldOutNoAccount,
  runApprovalId,
  runPhase,
} from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { fxItems } from "../../src/payfx/effects";
import { withHolds } from "../../src/payfx/hold";
import { buildPayFx } from "../../src/payfx/engine";
import { financeHolder, runView } from "../../src/payrun/flow/view";
import type { RunFlowAction } from "../../src/payrun/flow/state";
import { bonusRunRows } from "../../src/otherpay/runs";
import type { BonusRun } from "../../src/demo/bonus-state";

/**
 * Once the pay file is issued, an account number or a salary hold does
 * not edit the run, the file total or the held figure: it is a
 * rectification (LEDGER 24az). A person with no payment account is held
 * out of the file and flagged; they do not stop the run (24bj item 2).
 * A bonus run is an Other payment, never next month's wages (24ba).
 */
const source = buildDemoSource();
const d = source.at({});
const run = runApprovalId(d)!;
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const fin = financeHolder(d);
const maker = d.runPeople().makerId;
const on = "2026-10-27T09:50:00+04:00";

const asHr = (s: DemoState): DemoState => ({ ...s, role: "hr", meId: null,
  seatGrants: [] });
const asGm = (s: DemoState): DemoState => ({ ...s, role: "gm", meId: null,
  seatGrants: [] });
const FILE_FILS = 90_843_094n;
const HELD_FILS = 2_530_000n;

/** Everyone whose account is mistyped gets the letter's number. */
function accountsFixed(s: DemoState): DemoState {
  return approvalBlockedBy(d, s).reduce((x, id) => reduce(x, { type: "iban",
    employeeId: id, value: source.bankLetterIban(id) }), s);
}

const issue: RunFlowAction = { type: "rf-issue", run, by: hr, on,
  name: "ZDB-PAYROLL-2026-10.sif", people: 30, total: Number(FILE_FILS),
  blockers: [fin, gm] };
const holdOf = (id: string): Action => ({ type: "salary-hold", hold: {
  employeeId: id, reason: "Test", by: hr, role: "hr", on: "2026-10-27" } });

/** The run signed off by the General Manager and the file issued. */
function issued(s0: DemoState = INITIAL): DemoState {
  const signed = reduce(asGm(accountsFixed(s0)),
    { type: "decide", id: run, verdict: "approve" });
  const s = reduce(asHr(signed), issue as Action);
  expect(s.runFlow.file).not.toBeNull();
  return s;
}

const inFile = d.people.people().map((p) => p.id).filter((id) =>
  d.people.payslip(id)?.held === null);

describe("after the file is issued", () => {
  it("a salary hold or its release leaves the state as it was", () => {
    const s = issued();
    const who = inFile[0]!;
    expect(reduce(s, holdOf(who))).toBe(s);
    const held = reduce(INITIAL, holdOf(who));
    const both = issued(held);
    expect(both.salaryHolds).toHaveLength(1);
    expect(reduce(both, { type: "salary-release", employeeId: who }))
      .toBe(both);
  });

  it("an account number entered or taken back changes nothing", () => {
    const s = issued();
    const who = d.heldIds()[0]!;
    const iban = source.bankLetterIban(who);
    expect(reduce(s, { type: "iban", employeeId: who, value: iban }))
      .toBe(s);
    expect(reduce(s, { type: "unset-iban", employeeId: Object.keys(
      s.ibans)[0] ?? who })).toBe(s);
  });

  it("the file total and the held figure stay what was issued", () => {
    const s = issued();
    const before = withHolds(source.at(s.ibans), s).headline();
    const after = reduce(reduce(s, holdOf(inFile[0]!)),
      { type: "iban", employeeId: d.heldIds()[0]!,
        value: source.bankLetterIban(d.heldIds()[0]!) });
    const h = withHolds(source.at(after.ibans), after).headline();
    expect(h.sifTotalFils).toBe(before.sifTotalFils);
    expect(h.heldNetFils).toBe(before.heldNetFils);
    expect(h.sifPeople).toBe(before.sifPeople);
    expect(s.runFlow.file?.total).toBe(Number(FILE_FILS));
  });

  it("a toast Undo made before the issue does nothing after it", () => {
    // HR holds a salary; the toast's Undo (a release) is kept; the file
    // is issued; the Undo is pressed.
    const who = inFile[0]!;
    const held = reduce(asHr(INITIAL), holdOf(who));
    const s = issued(held);
    const undo: Action = { type: "salary-release", employeeId: who };
    expect(reduce(s, undo)).toBe(s);
    expect(reduce(s, undo).salaryHolds.map((h) => h.employeeId))
      .toEqual([who]);
  });

  it("other changes still work (the lock is only for the run)", () => {
    const s = issued();
    const t = reduce(s, { type: "toggle-amounts" });
    expect(t.hideAmounts).toBe(true);
  });
});

describe("before the file is issued they work as they did", () => {
  it("a hold moves the file and the held figure; a release restores", () => {
    const who = inFile[0]!;
    const net = d.people.payslip(who)!.netFils;
    const s = reduce(asHr(INITIAL), holdOf(who));
    expect(s.salaryHolds).toHaveLength(1);
    const h = withHolds(source.at(s.ibans), s).headline();
    expect(h.sifTotalFils).toBe(FILE_FILS - net);
    expect(h.heldNetFils).toBe(HELD_FILS + net);
    const back = reduce(s, { type: "salary-release", employeeId: who });
    expect(withHolds(source.at(back.ibans), back).headline().sifTotalFils)
      .toBe(FILE_FILS);
  });

  it("an account number is saved and undone", () => {
    const who = d.heldIds()[0]!;
    const s = reduce(asHr(INITIAL), { type: "iban", employeeId: who,
      value: source.bankLetterIban(who) });
    expect(s.ibans[who]).toBeDefined();
    expect(reduce(s, { type: "unset-iban", employeeId: who }).ibans[who])
      .toBeUndefined();
  });
});

describe("a missing payment account holds the person out, not the run", () => {
  it("the untouched story: one person held out, one failing the check", () => {
    expect(heldOutNoAccount(d)).toEqual(["emp-023"]);
    expect(approvalBlockedBy(d, INITIAL)).toEqual(["emp-027"]);
    expect(accountsToFix(d)).toEqual(["emp-023", "emp-027"]);
    const h = d.headline();
    expect(h.sifTotalFils).toBe(FILE_FILS);
    expect(h.heldNetFils).toBe(HELD_FILS);
    expect(waitingCount(d, asHr(INITIAL))).toBe(4);
  });

  it("with the failing account fixed, the run can be signed and issued", () => {
    const fixed = accountsFixed(INITIAL);
    const after = source.at(fixed.ibans);
    expect(approvalBlockedBy(after, fixed)).toEqual([]);
    // The person with no account is still held out, with the same
    // figures; the run is open for sign-off.
    expect(heldOutNoAccount(after)).toEqual(["emp-023"].filter(
      (id) => after.heldIds().includes(id)));
    expect(runPhase(after, fixed)).toBe("approve");
    const s = issued(INITIAL);
    expect(s.decided[run]).toBe("approve");
    expect(s.runFlow.file?.people).toBe(30);
  });

  it("only a failing account number blocks the sign-off", () => {
    const fixedOne = reduce(INITIAL, { type: "iban", employeeId: "emp-027",
      value: source.bankLetterIban("emp-027") });
    const after = source.at(fixedOne.ibans);
    expect(approvalBlockedBy(after, fixedOne)).toEqual([]);
    expect(after.heldIds()).toEqual(["emp-023"]);
    expect(after.headline().heldNetFils).toBe(HELD_FILS);
    expect(runView(after, asGm(fixedOne)).financeWaiting).toBe(false);
  });
});

describe("a bonus run is an Other payment, not next month's wages", () => {
  const fx = buildPayFx();
  const row = fx.ctx.bonusRows[0]!;
  const bonus: BonusRun = { id: "bonus-run-1", planId: "p", label: "Q3",
    scope: "all", ids: [row.employeeId],
    created: { by: hr, role: "hr", on: "2026-10-27" },
    sent: { by: hr, role: "hr", on: "2026-10-27" },
    decision: { by: gm, role: "gm", on: "2026-10-27", verdict: "signed" },
    totals: { count: 1, gross: row.net, net: row.net } };
  const s: DemoState = { ...INITIAL, bonusRuns: [bonus] };

  it("it adds nothing to the next run, its journal or its net", () => {
    const items = fxItems(s, fx.ctx);
    expect(items.filter((i) => i.employeeId === row.employeeId &&
      (i.kind as string) === "bonus")).toEqual([]);
    const next = fx.nextRun(items);
    const none = fx.nextRun(fxItems(INITIAL, fx.ctx));
    expect(next.net).toBe(none.net);
    expect(next.payments).toBe(none.payments);
  });

  it("it is listed in Other payments, and paid there once", () => {
    const rows = bonusRunRows(s);
    expect(rows.map((r) => r.id)).toEqual(["bonus-run-1"]);
    expect(rows[0]!.paid).toBeNull();
    const paid = reduce(asHr(s), { type: "op-paid", id: "bonus-run-1",
      by: hr, on, ref: "REF-1" });
    expect(bonusRunRows(paid)[0]!.paid?.ref).toBe("REF-1");
    // Once: a second record is refused.
    expect(reduce(paid, { type: "op-paid", id: "bonus-run-1", by: hr,
      on, ref: "REF-2" })).toBe(paid);
    // Not a run that is not signed off; not a seat that may not.
    expect(reduce(asHr({ ...INITIAL, bonusRuns: [{ ...bonus,
      decision: null }] }), { type: "op-paid", id: "bonus-run-1", by: hr,
    on, ref: "REF-1" }).otherPay.runsPaid?.["bonus-run-1"]).toBeUndefined();
    expect(reduce({ ...s, role: "manager" }, { type: "op-paid",
      id: "bonus-run-1", by: hr, on, ref: "REF-1" }).otherPay.runsPaid
      ?.["bonus-run-1"]).toBeUndefined();
  });

  it("paying it moves no headline figure", () => {
    const paid = reduce(asHr(s), { type: "op-paid", id: "bonus-run-1",
      by: hr, on, ref: "REF-1" });
    const h = source.at(paid.ibans).headline();
    expect(h.netTotalFils).toBe(93_373_094n);
    expect(h.grossTotalFils).toBe(93_868_094n);
    expect(h.sifTotalFils).toBe(FILE_FILS);
    expect(h.heldNetFils).toBe(HELD_FILS);
    expect(waitingCount(source.at({}), asHr(paid))).toBe(4);
  });
});
