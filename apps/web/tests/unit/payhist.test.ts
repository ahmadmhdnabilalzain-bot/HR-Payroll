import { importRevisions } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type Action, type DemoState }
  from "../../src/demo/state";
import { personFor } from "../../src/demo/time-off";
import { bankRow, bankSummary, endingOf } from "../../src/payhist/bank";
import { changeExplain } from "../../src/payhist/explain";
import {
  beforeOf,
  revisionFacts,
  sampleHistory,
} from "../../src/payhist/facts";
import { historyOf, swiftOf, type StoredRevision }
  from "../../src/payhist/model";
import type { PayHistAction } from "../../src/payhist/state";
import { AR, EN, sayIn } from "../../src/payhist/words";
import { tenantCompany } from "../../src/tenant/company";
import { findMoney } from "../../src/ui/moneyScan";

const src = buildDemoSource();
const d = src.at({});
const c = tenantCompany();
const hr = personFor(d, "hr");
const gm = personFor(d, "gm");
const on = "2026-10-27T10:05:00+04:00";
const asOf = d.payCalendar().asOf;
const say = sayIn("en");

const as = (role: "hr" | "gm", s: DemoState = INITIAL): DemoState =>
  ({ ...s, role, meId: null, seatGrants: [], readOnly: false });

function go(s: DemoState, a: PayHistAction): DemoState {
  const next = reduce(s, a as Action);
  const e = next === s ? null : auditFor(a as Action, s, src.at(s.ibans));
  return e === null ? next : reduce(next, { type: "audit-append",
    entry: e });
}

const checkIn = (s: DemoState, text: string) =>
  importRevisions(text, revisionFacts(c, s.payHist), asOf);

const toStored = (r: StoredRevision): StoredRevision => ({
  employeeId: r.employeeId, effective: r.effective, basic: r.basic,
  reason: r.reason, line: r.line });

function stored(): DemoState {
  const s = as("hr");
  const r = checkIn(s, sampleHistory(c, s.payHist, asOf));
  expect(r.problems).toEqual([]);
  return go(s, { type: "ph-store", rows: r.rows.map(toStored), by: hr,
    on });
}

describe("salary history import", () => {
  it("the sample is clean, ends on today's basic, and is stored", () => {
    const r = checkIn(as("hr"), sampleHistory(c, as("hr").payHist, asOf));
    expect(r.rows).toHaveLength(9);
    expect(r.warnings).toEqual([]);
    const s = stored();
    expect(s.payHist.files[0]?.id).toBe("RH-0001");
    const a = s.auditAdded.at(-1)!;
    expect(a.action).toBe("pay.salary-history-stored");
    expect(findMoney(a.summary)).toEqual([]);
    const id = r.rows[0]!.employeeId;
    expect(historyOf(s.payHist, id).map((x) => x.effective))
      .toEqual(r.rows.filter((x) => x.employeeId === id)
        .map((x) => x.effective));
  });

  it("refuses the same dates again and a file from the GM", () => {
    const s = stored();
    const again = checkIn(s, sampleHistory(c, INITIAL.payHist, asOf));
    expect(again.problems.every((p) => p.code === "already-stored"))
      .toBe(true);
    const r = checkIn(as("gm"), sampleHistory(c, INITIAL.payHist, asOf));
    const act = { type: "ph-store", rows: r.rows.map(toStored), by: gm,
      on } as Action;
    expect(reduce(as("gm"), act)).toEqual(as("gm"));
  });

  it("points a row before joining to Pay before joining", () => {
    const e = c.employees[0]!;
    const r = checkIn(as("hr"), "employee_id,effective_date," +
      `basic_monthly\n${e.id},1990-01-01,5000`);
    expect(r.problems[0]?.code).toBe("before-joining");
    expect(say("p.before-joining", { value: "x" }))
      .toContain("Pay before joining");
  });

  it("works out each change from the basic before, explained", () => {
    const s = stored();
    const id = s.payHist.files[0]!.rows[0]!.employeeId;
    const rows = historyOf(s.payHist, id);
    const before = beforeOf(s.payHist, rows);
    expect(before[0]).toBeNull();
    expect(before[1]).toBe(rows[0]!.basic);
    for (const [i, r] of rows.entries()) {
      const ex = changeExplain({ ...r, before: before[i] ?? null,
        name: "A", day: r.effective }, say);
      expect(contractProblems(ex)).toEqual([]);
    }
  });

  it("is taken back by the person who stored it", () => {
    const s = stored();
    const undo = (by: string) => ({ type: "ph-unstore", id: "RH-0001",
      by, on }) as Action;
    expect(reduce(s, undo(gm))).toEqual(s);
    const back = go(s, { type: "ph-unstore", id: "RH-0001", by: hr, on });
    expect(back.payHist.files[0]?.undone?.by).toBe(hr);
    expect(historyOf(back.payHist, s.payHist.files[0]!.rows[0]!
      .employeeId)).toEqual([]);
  });
});

describe("SWIFT code on the bank record", () => {
  const id = c.employees[0]!.id;
  it("saves a code whose form is right, by HR, with an audit line", () => {
    let s = go(as("hr"), { type: "ph-swift", employeeId: id,
      code: "zrqd ae ad", by: hr, on });
    expect(swiftOf(s.payHist, id)).toBe("ZRQDAEAD");
    expect(s.auditAdded.at(-1)?.action).toBe("people.swift-code-changed");
    expect(s.auditAdded.at(-1)?.subject.personId).toBe(id);
    // A bad form, or the GM, changes nothing.
    expect(reduce(s, { type: "ph-swift", employeeId: id, code: "ZRQ",
      by: hr, on } as Action)).toEqual(s);
    expect(reduce(as("gm", s), { type: "ph-swift", employeeId: id,
      code: "ZRQDAEADXXX", by: gm, on } as Action)).toEqual(as("gm", s));
    s = go(s, { type: "ph-swift", employeeId: id, code: "", by: hr, on });
    expect(swiftOf(s.payHist, id)).toBe("");
    expect(s.auditAdded.at(-1)?.summary).toContain("cleared");
  });

  it("checks the code against the account's country", () => {
    let s = go(as("hr"), { type: "ph-swift", employeeId: id,
      code: "ZRQDGB2L", by: hr, on });
    const r = bankRow(s.payHist, id, "AE07 •••• 0017", "ROUT");
    expect(r.state).toBe("bad");
    expect(r.problems).toEqual(["country-differs"]);
    expect(r.ending).toBe("•••• 0017");
    s = go(s, { type: "ph-swift", employeeId: id, code: "ZRQDAEAD",
      by: hr, on });
    expect(bankRow(s.payHist, id, "AE07 •••• 0017", "R").state)
      .toBe("ok");
    expect(bankSummary([r, bankRow(s.payHist, "x", null, "")]))
      .toEqual({ n: 2, set: 1, none: 1, bad: 1 });
    expect(endingOf(null)).toBeNull();
  });

  it("has every word in Arabic with the same placeholders", () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    const holes = (t: string) => (t.match(/\{\w+\}/g) ?? []).sort();
    for (const k of Object.keys(EN)) {
      expect([k, holes(AR[k]!)]).toEqual([k, holes(EN[k]!)]);
    }
    expect(Object.values(EN).join(" ")).not.toMatch(/approv|valid code/i);
  });
});
