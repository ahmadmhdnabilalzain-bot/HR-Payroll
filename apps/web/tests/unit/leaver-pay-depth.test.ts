import { fils } from "@payroll/engine";
import { payslipInput } from "@payroll/demo-data";
import { describe, expect, it } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildPayView } from "../../src/demo/data/pay";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";
import type { FxItem } from "../../src/payfx/effects";
import { rolledLoans } from "../../src/payfx/engine";
import {
  leaverFx,
  rollBalance,
  settledNet,
  unrecovered,
} from "../../src/payfx/leaver";
import {
  noteOk,
  noticeNotes,
  noticeTasks,
  recipientsFor,
} from "../../src/payfx/notices";
import { demoCompany } from "../../src/tenant/company";

const d = buildDemoSource().at({});
const run = d.runPeople();

const item = (o: Partial<FxItem> & Pick<FxItem, "id" | "kind" |
  "direction" | "amount">): FxItem => ({ employeeId: "emp-x", label: o.id,
  wage: false, months: null, principal: null, href: "#/x", ...o });

describe("a leaver's claims, loans and fines in the settlement", () => {
  it("adds a claim, takes off a loan's principal and a fine", () => {
    const fx = leaverFx([
      item({ id: "c", kind: "claim", direction: "pay",
        amount: fils(50_000n) }),
      item({ id: "l", kind: "loan", direction: "take",
        amount: fils(100_000n), principal: fils(1_200_000n) }),
      item({ id: "f", kind: "fine", direction: "take",
        amount: fils(40_000n) })], "emp-x",
    [{ ref: "LN-9", balance: fils(300_000n) }]);
    expect(fx.lines.map((l) => l.amount)).toEqual(
      [-300_000n, 50_000n, -1_200_000n, -40_000n]);
    expect(fx.adjust).toBe(-1_490_000n);
    expect(settledNet(fils(2_000_000n), fx)).toBe(510_000n);
    expect(unrecovered(fils(2_000_000n), fx)).toBe(0n);
  });

  it("never goes below zero and says what is left owed", () => {
    const fx = leaverFx([item({ id: "f", kind: "fine", direction: "take",
      amount: fils(900n) })], "emp-x", []);
    expect(settledNet(fils(500n), fx)).toBe(0n);
    expect(unrecovered(fils(500n), fx)).toBe(400n);
  });

  it("another person's items are not counted", () => {
    const fx = leaverFx([item({ id: "f", kind: "fine", direction: "take",
      amount: fils(900n), employeeId: "emp-y" })], "emp-x", []);
    expect(fx.lines).toEqual([]);
    expect(fx.adjust).toBe(0n);
  });

  it("the untouched story changes nothing: no adjustment for any " +
    "leaver, the settlement stays 191,702.27", async () => {
    const pay = buildPayView();
    expect(pay.settlements.some((x) => x.total === 19_170_227n)).toBe(true);
    for (const x of pay.settlements) {
      const fx = leaverFx([], x.employeeId, pay.loans.filter((l) =>
        l.employeeId === x.employeeId && l.status !== "closed")
        .map((l) => ({ ref: l.ref, balance: l.balance })));
      expect(fx.adjust, x.name).toBe(0n);
      expect(settledNet(x.total, fx)).toBe(x.total);
    }
  });
});

describe("a loan's balance rolls from month to month", () => {
  it("takes the instalment from what was left, never more", () => {
    expect(rollBalance(fils(2_000_000n), fils(600_000n)))
      .toEqual({ taken: 600_000n, after: 1_400_000n });
    expect(rollBalance(fils(200_000n), fils(600_000n)))
      .toEqual({ taken: 200_000n, after: 0n });
  });

  it("November starts from October's balance after, not October's " +
    "opening balance; October itself is untouched", () => {
    const c = demoCompany();
    const slip = c.payRun.payslips.find((s) =>
      s.payslip.loanBalances.some((l) => l.ref === "LN-2041"))!;
    const e = c.employees.find((x) => x.id === slip.employeeId)!;
    const oct = payslipInput(e, { year: 2026, month: 10 });
    const nov = payslipInput(e, { year: 2026, month: 11 });
    expect(rolledLoans(c, e.id, oct, { year: 2026, month: 10 })).toBe(oct);
    const after = slip.payslip.loanBalances
      .find((l) => l.ref === "LN-2041")!.after;
    const rolled = rolledLoans(c, e.id, nov, { year: 2026, month: 11 });
    expect(rolled.loans[0]!.balance).toBe(after);
    expect(after).toBeLessThan(nov.loans[0]!.balance);
  });
});

describe("a pay line sent to a named person with a note", () => {
  const send = (s: DemoState, to: string): DemoState => reduce(s,
    { type: "pay-notice-send", notice: { kind: "held-salary",
      subject: "Test Person", href: "#/pay-run/gate/holds",
      recipientId: to, note: "Please check the documents", by: run.makerId,
      role: "hr", on: "2026-10-27" } });

  it("goes to the chosen person's bell and To-do, not the sender's",
    () => {
      const s = send({ ...INITIAL, role: "hr" }, run.checkerId);
      expect(s.payNotices).toHaveLength(1);
      const gm = { ...s, role: "gm" as const };
      expect(noticeTasks(d, gm)).toHaveLength(1);
      expect(noticeTasks(d, gm)[0]!.detail).toContain(
        "Please check the documents");
      expect(noticeNotes(d, gm)).toHaveLength(1);
      expect(noticeTasks(d, { ...s, role: "hr" })).toEqual([]);
      // Opening it closes the row.
      const read = reduce(gm, { type: "pay-notice-read",
        id: s.payNotices[0]!.id });
      expect(noticeTasks(d, read)).toEqual([]);
    });

  it("take back removes it", () => {
    const s = send({ ...INITIAL, role: "hr" }, run.checkerId);
    const back = reduce(s, { type: "pay-notice-undo",
      id: s.payNotices[0]!.id });
    expect(back.payNotices).toEqual([]);
  });

  it("the recipients are the pay run's people, never the sender", () => {
    const hr = recipientsFor(d, { ...INITIAL, role: "hr" });
    expect(hr.map((r) => r.id)).toEqual([run.checkerId]);
    const gm = recipientsFor(d, { ...INITIAL, role: "gm" });
    expect(gm.map((r) => r.id)).toEqual([run.makerId]);
  });

  it("a note is required", () => {
    expect(noteOk("  ")).toBe(false);
    expect(noteOk(" why ")).toBe(true);
  });

  it("an untouched story has no notices and no rows", () => {
    expect(INITIAL.payNotices).toEqual([]);
    expect(noticeTasks(d, { ...INITIAL, role: "gm" })).toEqual([]);
  });
});
