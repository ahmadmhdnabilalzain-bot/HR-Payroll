import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain/types";
import { demoRevenue } from "../../src/desk/hiroi/demo-adapter";
import { hiroiDoc } from "../../src/desk/hiroi/doc";
import { costExplain, payExplain, revExplain }
  from "../../src/desk/hiroi/explain";
import { divRound, IDEA, mayOpen, periodOf, picture, tenthsText }
  from "../../src/desk/hiroi/model";
import page from "../../src/desk/hiroi/page";
import type { RevenuePort } from "../../src/desk/hiroi/port";
import { AR, EN, sayIn } from "../../src/desk/hiroi/words";
import { hireCost, requestsNow } from "../../src/people/hiring/model";
import { ctx, d, log, start } from "../helpers/desk";

const say = sayIn("en");
const reading = (s = start("hr")) => demoRevenue(s.sales, d.people.asOf)
  .read({ ...periodOf(d.people.asOf), departmentIds: [] });
const withRev = (fils = 600_000_000, dept = "dept-corp") => log(
  start("hr"), { idea: IDEA, kind: "hiroi-revenue", ref: dept,
    data: { fils } });
const pic = (s = start("hr"), r = reading(s)) => picture(ctx(s), s, r);

describe("cost per head, from the payroll", () => {
  it("reads the departments' own cost and heads, read only", () => {
    const p = pic();
    const src = d.departments();
    expect(p.depts.map((x) => [x.id, x.heads, x.monthly]))
      .toEqual(src.map((x) => [x.id, x.headcount, x.costFils]));
    const corp = p.depts.find((x) => x.id === "dept-corp")!;
    expect(corp.costPerHead).toBe(divRound(corp.monthly * 12n, 5n));
  });
  it("shows no revenue until it is given", () => {
    const p = pic();
    expect(p.given).toBe(0);
    for (const x of p.depts) {
      expect([x.revenue, x.revenuePerHead]).toEqual([null, null]);
    }
    for (const h of p.hires) {
      expect([h.tenths, h.why]).toEqual([null, "no-revenue"]);
    }
  });
});

describe("revenue from the company", () => {
  it("is the entered figure over the heads", () => {
    const p = pic(withRev());
    const corp = p.depts.find((x) => x.id === "dept-corp")!;
    expect(corp.revenue?.from).toBe("entered");
    expect(corp.revenuePerHead).toBe(120_000_000n);
    expect(p.given).toBe(1);
  });
  it("the latest entry wins and an undo is the log's", () => {
    let s = withRev(600_000_000);
    s = log(s, { idea: IDEA, kind: "hiroi-revenue", ref: "dept-corp",
      data: { fils: 1_000_000_000 } });
    expect(pic(s).depts.find((x) => x.id === "dept-corp")!.revenue!.fils)
      .toBe(1_000_000_000n);
  });
  it("the demo adapter is labelled and gives the company figure only",
    () => {
      const r = reading();
      expect(r.adapter.demo).toBe(true);
      expect(r.rows.map((x) => x.scope)).toEqual(["company"]);
      const net = pic().company.revenue;
      expect(net).toBe(r.rows[0]!.fils);
      expect(net! > 0n).toBe(true);
    });
  it("another adapter can be swapped in, with department rows", () => {
    const other: RevenuePort = { read: () => ({ adapter: { id: "x",
      demo: false, asOf: "2026-10-27" }, rows: [{ scope: "department",
      departmentId: "dept-retail", fils: 800_000_000n, basis: "x" }] }) };
    const s = start("hr");
    const p = picture(ctx(s), s, other.read({ from: "", to: "",
      departmentIds: [] }));
    const r = p.depts.find((x) => x.id === "dept-retail")!;
    expect([r.revenue?.from, r.revenuePerHead]).toEqual(["port",
      100_000_000n]);
    expect(p.company.revenue).toBeNull();
    // A typed figure still wins over the port's.
    const s2 = withRev(400_000_000, "dept-retail");
    expect(picture(ctx(s2), s2, other.read({ from: "", to: "",
      departmentIds: [] })).depts.find((x) => x.id === "dept-retail")!
      .revenue!.from).toBe("entered");
  });
  it("is off when the sales module is off", () => {
    expect(demoRevenue(start("hr").sales, "2026-10-27", false)
      .read({ from: "", to: "", departmentIds: [] }).rows).toEqual([]);
  });
});

describe("the payback estimate", () => {
  it("is annual cost over revenue per head over twelve, to a tenth", () => {
    const s = withRev();
    const p = pic(s);
    const h = p.hires.find((x) => x.id === "hreq-002")!;
    const r = requestsNow(d, s).find((x) => x.id === "hreq-002")!;
    const annual = hireCost(d, s, { grade: r.grade, startIso: r.startIso,
      headcount: 1, budgetId: r.budgetId }).cost.firstYear;
    expect(h.annual).toBe(annual);
    expect(h.tenths).toBe(divRound(annual * 120n, 120_000_000n));
    expect(tenthsText(49n)).toBe("4.9");
  });
  it("lists open requisitions only, and none for a department without " +
    "revenue", () => {
    const p = pic(withRev());
    expect(p.hires.map((h) => h.id).sort()).toEqual(["hreq-002",
      "hreq-003"]);
    expect(p.hires.find((h) => h.id === "hreq-003")!.why)
      .toBe("no-revenue");
  });
  it("explains every input and the arithmetic, and says so", () => {
    const s = withRev();
    const p = pic(s);
    const dept = p.depts.find((x) => x.id === "dept-corp")!;
    const h = p.hires.find((x) => x.id === "hreq-002")!;
    const e = payExplain(say, h, dept, "en");
    expect(contractProblems(e)).toEqual([]);
    expect(e.inputs.length).toBe(4);
    expect(e.notComputed.join(" ")).toMatch(/not attributed to any person/);
    expect(e.title).toMatch(/estimate/i);
    expect(contractProblems(costExplain(say, dept))).toEqual([]);
    expect(contractProblems(revExplain(say, dept, "en"))).toEqual([]);
  });
});

describe("seats, words and files", () => {
  it("is closed to IT, read-only and manager seats", () => {
    expect(mayOpen(ctx(start("hr")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("gm")).viewer)).toBe(true);
    expect(mayOpen(ctx(start("it")).viewer)).toBe(false);
    expect(mayOpen(ctx(start("manager")).viewer)).toBe(false);
    expect(mayOpen(ctx({ ...start("gm"), readOnly: true }).viewer))
      .toBe(false);
  });
  it("audit verbs carry no name, id or amount", () => {
    for (const [k, v] of Object.entries(page.verbs)) {
      expect(v, k).not.toMatch(/emp-|AED|\d/);
    }
  });
  it("has no per-person revenue anywhere in the picture", () => {
    const p = pic(withRev());
    expect(JSON.stringify(p, (_k, v) => typeof v === "bigint"
      ? String(v) : v)).not.toMatch(/emp-\d/);
  });
  it("the file masks its amount columns", () => {
    const doc = hiroiDoc(pic(withRev()), say, "en");
    expect(doc.sections[0]!.table!.money).toEqual([2, 3, 4, 5]);
    expect(doc.sections[1]!.table!.money).toEqual([3]);
  });
  it("has Arabic for every English key with the same placeholders", () => {
    const ph = (t: string): string[] => (t.match(/\{\w+\}/g) ?? []).sort();
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
    for (const k of Object.keys(EN)) {
      expect(ph(AR[k]!), k).toEqual(ph(EN[k]!));
      expect(`${EN[k]!} ${AR[k]!}`, k).not.toMatch(/approved/i);
    }
  });
  it("period is the twelve months to today", () => {
    expect(periodOf("2026-10-27")).toEqual({ from: "2025-10-28",
      to: "2026-10-27" });
  });
});
