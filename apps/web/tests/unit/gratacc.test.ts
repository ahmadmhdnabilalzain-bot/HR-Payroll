import { checkBalanced } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain";
import { auditFor } from "../../src/demo/audit-actions";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { buildExtrasSource } from "../../src/demo/data/payroll-extras";
import { buildPayView } from "../../src/demo/data/pay";
import { runApprovalId } from "../../src/demo/derive";
import { INITIAL, reduce, type Action, type DemoState, type Role }
  from "../../src/demo/state";
import { personExplain, runExplain, totalExplain }
  from "../../src/gratacc/explain";
import { gratuityPostingsOf, peopleOf, runAccrual }
  from "../../src/gratacc/ledger";
import { gaPostings, liabilityOf, whyNotRange }
  from "../../src/gratacc/model";
import { AR, EN, sayIn } from "../../src/gratacc/words";
import { buildLedger, trialOf } from "../../src/ledger/derive";
import { sourcesOf } from "../../src/ledger/sources";

const src = buildDemoSource();
const x = buildExtrasSource();
const pay = buildPayView();
const d0 = src.at({});
const run = runApprovalId(d0)!;
const as = (role: Role): DemoState => ({ ...INITIAL, role });
const signed = (s: DemoState): DemoState => ({ ...s,
  decided: { ...s.decided, [run]: "approve" } });
const on = (posting: boolean): Action => ({ type: "ga-setting",
  setting: { posting, method: "statutory-entitlement" }, by: "x",
  on: "2026-10-27" });
const ledgerOf = (s: DemoState) =>
  buildLedger(sourcesOf(src.at(s.ibans), s, x, pay));
const say = sayIn("en");
const day = (iso: string): string => iso;

describe("the gratuity accrual setting", () => {
  it("is off in the untouched demo", () => {
    expect(INITIAL.gratAcc.posting).toBe(false);
  });

  it("only the General manager changes it; a read-only seat cannot", () => {
    expect(reduce(as("hr"), on(true)).gratAcc.posting).toBe(false);
    expect(reduce({ ...as("gm"), readOnly: true }, on(true)).gratAcc
      .posting).toBe(false);
    const s = reduce(as("gm"), on(true));
    expect(s.gratAcc.posting).toBe(true);
    expect(s.gratAcc.log).toHaveLength(1);
    expect(reduce(s, on(true))).toBe(s);
  });

  it("writes an audit line with no amount", () => {
    const e = auditFor(on(true), as("gm"), d0)!;
    expect(e.action).toBe("pay.gratuity-accrual-setting");
    expect(e.summary).toMatch(/turned the gratuity accrual posting on/);
    expect(e.summary).not.toMatch(/\d{1,3},\d{3}|AED/);
  });
});

describe("posting to the ledger", () => {
  it("off: the ledger's sources and journals do not change", () => {
    const s = signed(as("gm"));
    expect(gratuityPostingsOf(d0, s, true)).toEqual({});
    expect(ledgerOf(s).journals.some((j) => j.source ===
      "gratuity-accrual")).toBe(false);
    expect(ledgerOf(s).standing.some((j) => j.event ===
      "gratuity-accrual")).toBe(false);
  });

  it("on and signed: one balanced journal, once, 5210 against 2210", () => {
    const s = signed(reduce(as("gm"), on(true)));
    const l = ledgerOf(s);
    const js = l.journals.filter((j) => j.source === "gratuity-accrual");
    expect(js).toHaveLength(1);
    const j = js[0]!;
    expect(j.id).toBe("auto:gratuity-accrual:2026-10");
    expect(checkBalanced(j.lines)).toBe(j.total);
    const a = runAccrual(d0, s, true)!;
    const dr = j.lines.filter((y) => y.account === "5210")
      .reduce((n, y) => n + y.debit - y.credit, 0n);
    expect(dr).toBe(a.up - a.down);
    expect(trialOf(l.journals, "S", true).balanced).toBe(true);
  });

  it("on but not signed: nothing posts, the run waits", () => {
    const s = reduce(as("gm"), on(true));
    const l = ledgerOf(s);
    expect(l.journals.some((j) => j.source === "gratuity-accrual"))
      .toBe(false);
    expect(l.standing.find((j) => j.event === "gratuity-accrual")?.waiting)
      .toBe("run-unsigned");
  });

  it("gives nothing while off, whatever the accrual", () => {
    const a = runAccrual(d0, as("gm"), true);
    expect(gaPostings(a, false, "2026-10-27", "x")).toEqual([]);
    expect(gaPostings(null, true, "2026-10-27", "x")).toEqual([]);
  });
});

describe("the liability report", () => {
  const people = peopleOf(d0);
  const l = liabilityOf(people, "2026-10-01", "2026-10-27",
    "statutory-entitlement");

  it("totals equal the rows and the change is end less start", () => {
    expect(l.rows.length).toBeGreaterThan(5);
    expect(l.closing).toBe(l.rows.reduce((n, r) => n + r.closing, 0n));
    expect(l.change).toBe(l.closing - l.opening);
  });

  it("refuses a reversed or missing range by name", () => {
    expect(whyNotRange("2026-10-27", "2026-10-01")).toBe("reversed");
    expect(whyNotRange("", "2026-10-01")).toBe("bad-date");
    expect(whyNotRange("2026-10-01", "2026-10-01")).toBeNull();
  });

  it("every explanation meets the explain contract", () => {
    const r = l.rows[0]!;
    const facts = { name: "A", joined: "2019-01-01", basic: 1n,
      workerClass: "expat-full-time" };
    expect(contractProblems(personExplain(r, facts, l, day, say)))
      .toEqual([]);
    expect(contractProblems(totalExplain(l, day, (z) => z, say)))
      .toEqual([]);
    const a = runAccrual(d0, as("gm"), true)!;
    expect(contractProblems(runExplain(a, day, (z) => z, say)))
      .toEqual([]);
  });
});

describe("the page's words", () => {
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();

  it("English and Arabic for every key, with the same holes", () => {
    for (const k of Object.keys(EN) as (keyof typeof EN)[]) {
      expect([k, holes(AR[k])]).toEqual([k, holes(EN[k])]);
      if (EN[k] !== "") expect([k, /[؀-ۿ]/.test(AR[k])]).toEqual([k, true]);
    }
  });

  it("no 'approved', no claim of compliance", () => {
    const all = Object.values(EN).join("\n");
    expect(all).not.toMatch(/\bapprov|compliant|certified|keka/i);
  });
});
