import { GRATUITY_PACKS, importSettlements } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { mayView } from "../../src/bulkexit/access";
import { balanceExplain, rowExplain } from "../../src/bulkexit/explain";
import {
  factsFor,
  leaversOf,
  lineBalance,
  owedOf,
  balanceOf,
} from "../../src/bulkexit/facts";
import { runState } from "../../src/bulkexit/model";
import { sampleFile } from "../../src/bulkexit/sample";
import { booked } from "../../src/bulkexit/Import";
import { whyNotPay } from "../../src/bulkexit/Resettle";
import { runSheet } from "../../src/bulkexit/RunPage";
import type { BulkExitAction } from "../../src/bulkexit/state";
import { AR, EN, sayIn } from "../../src/bulkexit/words";
import { contractProblems } from "../../src/components/explain/types";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { tenantCompany } from "../../src/tenant/company";
import { bulkExitPostings } from "../../src/bulkexit/events";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { buildLedger } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";
import { findMoney } from "../../src/ui/moneyScan";

const src = buildDemoSource();
const d = src.at({});
const c = tenantCompany();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const on = "2026-10-27T10:05:00+04:00";
const say = sayIn("en");
const asOf = d.payCalendar().asOf;

const as = (role: "hr" | "gm" | "it", s: DemoState = INITIAL)
  : DemoState => ({ ...s, role, meId: null, seatGrants: [],
  readOnly: false });

function go(s: DemoState, a: BulkExitAction | Action): DemoState {
  const next = reduce(s, a as Action);
  const e = next === s ? null : auditFor(a as Action, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

const check = (s: DemoState, text: string) =>
  importSettlements(text, factsFor(c, s), GRATUITY_PACKS);

/** HR books the sample file as a batch. */
function bookSample(s: DemoState = as("hr")): DemoState {
  const r = check(s, sampleFile(c, factsFor(c, s), asOf));
  expect(r.problems).toEqual([]);
  return go(as("hr", s), { type: "bx-book", rows: r.rows.map(booked),
    by: hr, on });
}

describe("bulk final settlement from a file", () => {
  it("the sample is three good rows, one with unpaid leave", () => {
    const r = check(as("hr"), sampleFile(c, factsFor(c, as("hr")), asOf));
    expect(r.rows).toHaveLength(3);
    const unpaid = r.rows.find((x) => x.input.unpaidLeaveDays > 0)!;
    const days = unpaid.trace.find((l) => l.id === "service.days")!;
    expect(days.inputs["unpaidLeaveDays"]).toBe("12");
    for (const x of r.rows) {
      expect(x.result.total).toBe(x.result.gratuity + x.result.leavePay);
      const ex = rowExplain(x, { name: "A", joined: "2020-01-01",
        basic: 100n }, say, (i) => i);
      expect(contractProblems(ex)).toEqual([]);
    }
  });

  it("refuses the seeded leaver: settled on their own page", () => {
    const id = c.payRun.settlements[0]!.employeeId;
    const r = check(as("hr"), "employee_id,last_day,reason," +
      `unpaid_leave_days,unused_leave_days\n${id},${asOf},notice,0,1`);
    expect(r.problems.map((p) => p.code)).toEqual(["settled"]);
  });

  it("books as a batch, by HR only, once per person, with audit", () => {
    const r = check(as("hr"), sampleFile(c, factsFor(c, as("hr")), asOf));
    const act: Action = { type: "bx-book", rows: r.rows.map(booked),
      by: gm, on } as Action;
    expect(reduce(as("gm"), act)).toEqual(as("gm"));
    const s = bookSample();
    expect(s.bulkExit.batches[0]?.id).toBe("BS-0001");
    expect(s.auditAdded.at(-1)?.action).toBe("pay.settle-batch-booked");
    expect(findMoney(s.auditAdded.at(-1)?.summary ?? "")).toEqual([]);
    // The same people again are refused.
    expect(reduce(s, act).bulkExit.batches).toHaveLength(1);
    // A row that does not add up is refused.
    const bad = { ...booked(r.rows[0]!), total: 1 };
    const one = { type: "bx-book", rows: [bad], by: hr, on } as Action;
    expect(reduce(as("hr"), one).bulkExit.batches).toEqual([]);
  });

  it("is taken back by its booker until someone in it is paid", () => {
    const s = bookSample();
    const undo = (by: string) => ({ type: "bx-unbook", id: "BS-0001", by,
      on }) as Action;
    expect(reduce(s, undo(gm))).toEqual(s);
    const back = go(s, undo(hr));
    expect(back.bulkExit.batches[0]?.undone?.by).toBe(hr);
    const id = s.bulkExit.batches[0]!.rows[0]!.employeeId;
    const paid = go(s, { type: "bx-pay", employeeId: id, amount: 100,
      ref: "TX-1", by: hr, on });
    expect(reduce(paid, undo(hr))).toEqual(paid);
  });
});

describe("resettlement run", () => {
  it("lists the leaver as owed once a part payment is recorded", () => {
    let s = bookSample();
    expect(owedOf(c, s)).toEqual([]);
    const l = leaversOf(c, s).find((x) => x.from === "BS-0001")!;
    s = go(s, { type: "bx-pay", employeeId: l.employeeId, amount: 1000,
      ref: "TX-77", by: hr, on });
    expect(s.auditAdded.at(-1)?.action).toBe("pay.exit-payment-recorded");
    const owed = owedOf(c, s);
    expect(owed.map((x) => x.employeeId)).toEqual([l.employeeId]);
    expect(owed[0]?.value.balance).toBe(BigInt(l.due - 1000));
    expect(contractProblems(balanceExplain(owed[0]!, "A",
      s.bulkExit.payments, [], say))).toEqual([]);
  });

  it("goes HR, then the General Manager, then paid; not a payroll", () => {
    let s = bookSample();
    const l = leaversOf(c, s).find((x) => x.from === "BS-0001")!;
    s = go(s, { type: "bx-pay", employeeId: l.employeeId, amount: 1000,
      ref: "TX-77", by: hr, on });
    const amount = Number(lineBalance(s, l).value.balance);
    s = go(s, { type: "bx-run", lines: [{ employeeId: l.employeeId,
      amount }], by: hr, on });
    const id = "RS-0001";
    expect(runState(s.bulkExit.runs[0]!)).toBe("waiting");
    // HR cannot sign; the GM signs off; paid by HR with a reference.
    expect(reduce(s, { type: "bx-run-sign", id, by: hr, on } as Action))
      .toEqual(s);
    s = go(as("gm", s), { type: "bx-run-sign", id, by: gm, on });
    expect(runState(s.bulkExit.runs[0]!)).toBe("signed-off");
    expect(reduce(as("hr", s), { type: "bx-run-paid", id, by: hr, on,
      ref: " " } as Action)).toEqual(as("hr", s));
    s = go(as("hr", s), { type: "bx-run-paid", id, by: hr, on,
      ref: "WIRE-9" });
    expect(runState(s.bulkExit.runs[0]!)).toBe("paid");
    expect(balanceOf(s, l).value.state).toBe("settled");
    expect(s.auditAdded.map((x) => x.action).slice(-3)).toEqual([
      "pay.resettle-made", "pay.resettle-signed", "pay.resettle-paid"]);
    for (const x of s.auditAdded.slice(-3)) {
      expect(x.subject.label).toContain("not a payroll");
    }
    const sheet = runSheet(s.bulkExit.runs[0]!, (x) => x, say);
    expect(sheet.title).toContain("not a payroll");
    expect(sheet.money).toEqual([2]);
  });

  it("the maker never signs, and a decline needs a reason", () => {
    let s = bookSample();
    const l = leaversOf(c, s).find((x) => x.from === "BS-0001")!;
    s = go(s, { type: "bx-pay", employeeId: l.employeeId, amount: 5,
      ref: "TX", by: hr, on });
    s = go(s, { type: "bx-run", lines: [{ employeeId: l.employeeId,
      amount: 9 }], by: gm, on });
    const gmSign = { type: "bx-run-sign", id: "RS-0001", by: gm, on };
    expect(reduce(as("gm", s), gmSign as Action)).toEqual(as("gm", s));
    const short = { type: "bx-run-decline", id: "RS-0001", by: gm, on,
      reason: "no" };
    expect(reduce(as("gm", s), short as Action)).toEqual(as("gm", s));
  });

  it("refuses a payment over the balance or with no reference", () => {
    const s = bookSample();
    const l = { ...leaversOf(c, s)[0]!, ...balanceOf(s,
      leaversOf(c, s)[0]!) };
    expect(whyNotPay(undefined, 1, "TX")).toBe("why.who");
    expect(whyNotPay(l, null, "TX")).toBe("why.amount");
    expect(whyNotPay(l, l.due + 1, "TX")).toBe("why.over");
    expect(whyNotPay(l, 1, " ")).toBe("why.ref");
    expect(whyNotPay(l, 1, "TX")).toBeNull();
  });

  it("leaves the seeded leaver's settlement at 191,702.27", () => {
    const seeded = leaversOf(c, as("hr")).filter((x) =>
      x.from === "settlement");
    expect(seeded.map((x) => x.due)).toEqual([19170227]);
  });
});

describe("the books", () => {
  it("posts the batch, the payment at exit and the paid run, balanced",
    () => {
      let s = bookSample();
      const l = leaversOf(c, s).find((x) => x.from === "BS-0001")!;
      s = go(s, { type: "bx-pay", employeeId: l.employeeId, amount: 1000,
        ref: "TX-77", by: hr, on });
      s = go(s, { type: "bx-run", lines: [{ employeeId: l.employeeId,
        amount: Number(lineBalance(s, l).value.balance) }], by: hr, on });
      s = go(as("gm", s), { type: "bx-run-sign", id: "RS-0001", by: gm,
        on });
      s = go(as("hr", s), { type: "bx-run-paid", id: "RS-0001", by: hr,
        on, ref: "WIRE-9" });
      const posts = bulkExitPostings(s.bulkExit);
      expect(posts.map((p) => p.id)).toEqual(["auto:bulk:BS-0001:booked",
        "auto:bulk:XP-0001:paid", "auto:bulk:RS-0001:paid"]);
      for (const p of posts) {
        const dr = p.lines.reduce((n, x) => n + x.debit, 0n);
        const cr = p.lines.reduce((n, x) => n + x.credit, 0n);
        expect(dr).toBe(cr);
      }
      const led = buildLedger(sourcesOf(src.at({}), s, buildExtrasSource(),
        buildPayView()));
      expect(led.exceptions).toEqual([]);
      expect(led.journals.filter((j) => j.detail.includes("BS-0001")))
        .toHaveLength(1);
      // Nothing booked: nothing posted, the default story unchanged.
      expect(bulkExitPostings(INITIAL.bulkExit)).toEqual([]);
    });
});

describe("who sees it and its words", () => {
  it("HR and the GM only; IT and read-only seats do not", () => {
    expect(mayView({ role: "hr", readOnly: false })).toBe(true);
    expect(mayView({ role: "gm", readOnly: false })).toBe(true);
    expect(mayView({ role: "it", readOnly: false })).toBe(false);
    expect(mayView({ role: "gm", readOnly: true })).toBe(false);
  });

  it("has every word in Arabic with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN)) {
      expect([k, holes(AR[k]!)]).toEqual([k, holes(EN[k]!)]);
    }
    expect(Object.values(EN).join(" ")).not.toMatch(/approv/i);
  });
});
