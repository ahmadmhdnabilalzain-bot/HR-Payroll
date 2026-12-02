import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState, type Role } from "../../src/demo/state";
import {
  bpsOf,
  budgetTotal,
  exceeds,
  forecastOf,
  readingOf,
  splitEvenly,
  sumRow,
  totalsByAccount,
  totalsByCc,
  varianceOf,
  visibleCells,
} from "../../src/budgets/calc";
import { actualsOf } from "../../src/budgets/actuals";
import { SEED_BUDGETS, SEED_MONTHLY } from "../../src/budgets/seed";
import {
  BUDGETS_INITIAL,
  DEFAULT_SETTINGS,
  keyOf,
  type BudgetsState,
  type Row,
} from "../../src/budgets/model";
import { figOf, pctText } from "../../src/budgets/report";
import { reduceBudgets, type BudgetsAction } from "../../src/budgets/state";
import { world } from "../../src/budgets/world";

const A = "emp-028";
const B = "emp-001";
const DAY = "2026-10-27";
const seat = (p: BudgetsState, role: Role = "hr"): DemoState =>
  ({ ...INITIAL, role, budgets: p });
const run = (p: BudgetsState, ...as: BudgetsAction[]): BudgetsState =>
  as.reduce((x, a) => reduceBudgets(seat(x), a).budgets, p);
const row = (n: number): Row => splitEvenly(n);
const rows = (...r: [string, number][]) => r.map(([account, n]) =>
  ({ account, months: [...row(n)] }));

describe("variance: the sign convention", () => {
  const table: [string, number, number, number, string][] = [
    // account, budget, actual, variance (favourable +), reading
    ["6120", 1000, 800, 200, "favourable"],
    ["6120", 1000, 1300, -300, "adverse"],
    ["6120", 1000, 1000, 0, "level"],
    ["4010", 1000, 1500, 500, "favourable"],
    ["4010", 1000, 700, -300, "adverse"],
  ];
  for (const [a, b, c, v, r] of table) {
    it(`${a} budget ${b} actual ${c} is ${v}, ${r}`, () => {
      expect(varianceOf(a, b, c)).toBe(v);
      expect(readingOf(varianceOf(a, b, c))).toBe(r);
    });
  }

  it("a percentage is whole basis points, empty without a budget", () => {
    expect(bpsOf(200, 1000)).toBe(2000);
    expect(bpsOf(-125, 1000)).toBe(-1250);
    expect(bpsOf(5, 0)).toBeNull();
    expect(pctText(-1250)).toBe("−12.5%");
    expect(pctText(2000)).toBe("20.0%");
    expect(pctText(null)).toBe("");
  });

  it("income and expense variance are mirror images", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1e9 }),
      fc.integer({ min: 0, max: 1e9 }), (b, a) =>
        varianceOf("6120", b, a) === -varianceOf("4010", b, a)));
  });

  it("the threshold needs the percent AND the minimum amount", () => {
    const s = DEFAULT_SETTINGS;
    expect(exceeds(-200_000, 1_000_000, s)).toBe(true);
    expect(exceeds(-90_000, 1_000_000, s)).toBe(false);
    // over 10 percent but under the minimum amount
    expect(exceeds(-50_000, 100_000, s)).toBe(false);
    // no budget at all: any difference over the minimum counts
    expect(exceeds(-300_000, 0, s)).toBe(true);
    // favourable counts as much as adverse
    expect(exceeds(300_000, 1_000_000, s)).toBe(true);
    expect(exceeds(0, 0, s)).toBe(false);
  });
});

describe("totals and the forecast", () => {
  it("a year total shared evenly adds back to exactly the total", () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 1e12 }), (n) => {
      const r = splitEvenly(n);
      return r.length === 12 && sumRow(r) === n &&
        Math.max(...r) - Math.min(...r) <= 1;
    }));
  });

  const cells = fc.dictionary(
    fc.tuple(fc.constantFrom("Finance", "Operations", "Company"),
      fc.constantFrom("5010", "6120", "4010", "6210"))
      .map(([c, a]) => keyOf(c, a)),
    fc.array(fc.integer({ min: 0, max: 1e8 }), { minLength: 12,
      maxLength: 12 }));

  it("the grand total equals the sum of every cell, however cut", () => {
    fc.assert(fc.property(cells, (c) => {
      const all = Object.values(c).reduce((a, r) => a + sumRow(r), 0);
      const sum = (m: Map<string, number>): number =>
        [...m.values()].reduce((a, n) => a + n, 0);
      return budgetTotal(c) === all && sum(totalsByCc(c)) === all &&
        sum(totalsByAccount(c)) === all;
    }));
  });

  it("the forecast is the budget before the books, the actual since, "
    + "and the budget for the rest", () => {
    fc.assert(fc.property(
      fc.array(fc.integer({ min: 0, max: 1e7 }), { minLength: 12,
        maxLength: 12 }),
      fc.array(fc.integer({ min: 0, max: 1e7 }), { minLength: 12,
        maxLength: 12 }), fc.integer({ min: 0, max: 11 }),
      (b, a, m) => {
        const f = figOf(false, b, a, m);
        const sum = (r: number[], i: number, j: number): number =>
          r.slice(i, j).reduce((x, n) => x + n, 0);
        const from = a.slice(0, m + 1).findIndex((n) => n !== 0);
        if (from === -1) {
          // No actual yet (G5): no variance, the forecast is the budget.
          return f.reading === "none" && f.varYtd === 0 &&
            f.varMtd === 0 && f.bpsYtd === null &&
            f.forecast === sum(b, 0, 12);
        }
        return f.from === from &&
          f.forecast === sum(b, 0, from) + forecastOf(b, a, m) &&
          f.forecast === sum(b, 0, from) + sum(a, 0, m + 1) +
            sum(b, m + 1, 12) &&
          f.budgetYtd === sum(b, from, m + 1) &&
          f.varYtd === f.budgetYtd - f.actualYtd &&
          f.varMtd === (b[m] ?? 0) - (a[m] ?? 0);
      }));
  });

  it("a line with no actual reads 'none', not a favourable variance",
    () => {
      const f = figOf(false, row(1_200_000), row(0), 9);
      expect(f).toMatchObject({ reading: "none", varYtd: 0, bpsYtd: null,
        actualYtd: 0, from: null });
      expect(f.budgetYtd).toBe(1_000_000);
    });

  it("when the year is over the forecast is the actual", () => {
    const a = row(1_200_000);
    expect(figOf(false, row(900_000), a, 11).forecast).toBe(1_200_000);
  });

  it("an income line is variance actual minus budget", () => {
    const f = figOf(true, row(1_200_000), row(1_800_000), 5);
    expect(f.varYtd).toBe(300_000);
    expect(f.reading).toBe("favourable");
  });
});

describe("the seeded budget", () => {
  it("is one signed-off 2026 budget in a round, valid shape", () => {
    expect(SEED_BUDGETS).toHaveLength(1);
    const b = world(BUDGETS_INITIAL)[0]!;
    expect(b).toMatchObject({ year: 2026, version: 1, state: "signed-off",
      seeded: true });
    expect(b.by).not.toBe(b.decidedBy);
    for (const [, , aed] of SEED_MONTHLY) expect(aed % 100).toBe(0);
    for (const r of Object.values(b.cells)) expect(r).toHaveLength(12);
  });
});

describe("pay accounts for a seat without view-pay-cost", () => {
  it("are left out of every total", () => {
    const c = { [keyOf("Finance", "5010")]: row(1_200_000),
      [keyOf("Finance", "6120")]: row(240_000) };
    expect(budgetTotal(visibleCells(c, false))).toBe(240_000);
    expect(budgetTotal(visibleCells(c, true))).toBe(1_440_000);
  });

  it("actuals fold a line with no department into the Company", () => {
    const j = { period: "2026-10", lines: [
      { account: "5010", debit: 500n, credit: 0n, department: "Finance" },
      { account: "5010", debit: 0n, credit: 100n, department: null },
      { account: "4010", debit: 0n, credit: 900n, department: "Ghost" },
      { account: "1010", debit: 900n, credit: 0n, department: null }] };
    const a = actualsOf([j as never], 2026, new Set(["Finance"]));
    expect(a.get(keyOf("Finance", "5010"))?.[9]).toBe(500);
    expect(a.get(keyOf("Company", "5010"))?.[9]).toBe(-100);
    expect(a.get(keyOf("Company", "4010"))?.[9]).toBe(900);
    expect(a.has(keyOf("Company", "1010"))).toBe(false);
    expect(actualsOf([j as never], 2025, new Set()).size).toBe(0);
  });
});

describe("the reducer", () => {
  const start = (): BudgetsState => run(BUDGETS_INITIAL,
    { type: "bud-new", year: 2027, by: A, on: DAY });

  it("starts a draft; version numbers count on", () => {
    const p = start();
    expect(world(p)[0]).toMatchObject({ id: "bud-1", year: 2027,
      version: 1, state: "draft" });
    // the seeded 2026 is in force, so a new 2026 begins as its copy
    const q = run(BUDGETS_INITIAL, { type: "bud-new", year: 2026, by: A,
      on: DAY });
    const v = world(q)[0]!;
    expect(v).toMatchObject({ version: 2, state: "draft" });
    expect(Object.keys(v.cells).length).toBe(SEED_MONTHLY.length);
  });

  it("only one open version per year; a bad year is refused", () => {
    const p = start();
    expect(run(p, { type: "bud-new", year: 2027, by: A, on: DAY }))
      .toBe(p);
    expect(run(BUDGETS_INITIAL, { type: "bud-new", year: 1999, by: A,
      on: DAY })).toBe(BUDGETS_INITIAL);
  });

  const save = (p: BudgetsState, id: string, by = A): BudgetsState =>
    run(p, { type: "bud-cc-save", id, cc: "Finance", by,
      rows: rows(["6120", 1_200_000], ["5010", 2_400_000]) });

  it("saves a cost centre's rows; refuses a bad account or month", () => {
    const p = save(start(), "bud-1");
    expect(budgetTotal(p.budgets[0]!.cells)).toBe(3_600_000);
    expect(totalsByCc(p.budgets[0]!.cells).get("Finance")).toBe(3_600_000);
    const bad = (r: { account: string; months: number[] }[]) => run(p,
      { type: "bud-cc-save", id: "bud-1", cc: "Finance", by: A, rows: r });
    expect(bad([{ account: "1010", months: [...row(1)] }])).toBe(p);
    expect(bad([{ account: "6120", months: [1, 2, 3] }])).toBe(p);
    expect(bad([{ account: "6120", months: [...row(1).map(() => -1)] }]))
      .toBe(p);
    expect(bad([...rows(["6120", 5]), ...rows(["6120", 5])])).toBe(p);
    // someone else's draft cannot be edited
    expect(save(p, "bud-1", B)).toBe(p);
  });

  it("an empty budget cannot be sent; send, take back, edit again", () => {
    const p = start();
    const send = { type: "bud-submit", id: "bud-1", by: A } as const;
    expect(run(p, send)).toBe(p);
    const q = run(save(p, "bud-1"), send);
    expect(world(q)[0]!.state).toBe("waiting");
    // a waiting budget is read only
    expect(save(q, "bud-1")).toBe(q);
    // only the sender takes it back
    expect(run(q, { type: "bud-takeback", id: "bud-1", by: B })).toBe(q);
    const r = run(q, { type: "bud-takeback", id: "bud-1", by: A });
    expect(world(r)[0]!.state).toBe("draft");
  });

  const waiting = (): BudgetsState => run(save(start(), "bud-1"),
    { type: "bud-submit", id: "bud-1", by: A });
  const decide = (verdict: "sign-off" | "decline", by: string,
    reason = "", role: Role = "gm") => reduceBudgets(seat(waiting(), role),
    { type: "bud-decide", id: "bud-1", verdict, by, on: DAY, reason })
    .budgets;

  it("the maker never signs off their own budget", () => {
    expect(decide("sign-off", A)).toEqual(waiting());
    expect(world(decide("sign-off", A))[0]!.state).toBe("waiting");
    expect(world(decide("sign-off", B))[0]!.state).toBe("signed-off");
  });

  it("a decline needs a reason of three characters", () => {
    expect(world(decide("decline", B, "no"))[0]!.state).toBe("waiting");
    const d = world(decide("decline", B, "Too high"))[0]!;
    expect(d).toMatchObject({ state: "declined", decideReason: "Too high" });
  });

  it("a signed-off budget is read only; a change supersedes the old",
    () => {
      let p = decide("sign-off", B);
      expect(save(p, "bud-1")).toBe(p);
      expect(run(p, { type: "bud-submit", id: "bud-1", by: A })).toBe(p);
      expect(world(p).find((x) => x.id === "bud-1")!.state)
        .toBe("signed-off");
      p = run(p, { type: "bud-new", year: 2027, by: B, on: DAY });
      const v2 = world(p)[0]!;
      expect(v2).toMatchObject({ version: 2, state: "draft" });
      expect(Object.keys(v2.cells)).toEqual(
        Object.keys(world(p)[1]!.cells));
      p = run(p, { type: "bud-cc-save", id: "bud-2", cc: "Finance",
        by: B, rows: rows(["6120", 600_000]) },
      { type: "bud-submit", id: "bud-2", by: B });
      expect(world(p).find((x) => x.id === "bud-1")!.state)
        .toBe("signed-off");
      p = reduceBudgets(seat(p, "hr"), { type: "bud-decide", id: "bud-2",
        verdict: "sign-off", by: A, on: DAY, reason: "" }).budgets;
      const w = world(p);
      expect(w.find((x) => x.id === "bud-2")!.state).toBe("signed-off");
      expect(w.find((x) => x.id === "bud-1")!.state).toBe("superseded");
    });

  it("a draft can be discarded by its maker only", () => {
    const p = start();
    expect(run(p, { type: "bud-discard", id: "bud-1", by: B })).toBe(p);
    expect(run(p, { type: "bud-discard", id: "bud-1", by: A }).budgets)
      .toEqual([]);
  });

  it("IT, a manager and an employee change nothing", () => {
    for (const role of ["it", "manager", "employee"] as const) {
      const s = seat(BUDGETS_INITIAL, role);
      expect(reduceBudgets(s, { type: "bud-new", year: 2027, by: A,
        on: DAY })).toBe(s);
    }
  });

  it("a finance seat may not save a pay account", () => {
    const p = start();
    const fin: DemoState = { ...seat(p, "employee"),
      seatGrants: ["finance_officer"] };
    const s = reduceBudgets(fin, { type: "bud-cc-save", id: "bud-1",
      cc: "Finance", by: A, rows: rows(["5010", 1200]) });
    expect(s).toBe(fin);
    // and what it saves leaves the pay rows it cannot see as they were
    const hr1 = save(p, "bud-1");
    const kept = reduceBudgets({ ...fin, budgets: hr1 }, {
      type: "bud-cc-save", id: "bud-1", cc: "Finance", by: A,
      rows: rows(["6120", 6000]) }).budgets;
    expect(kept.budgets[0]!.cells[keyOf("Finance", "5010")]).toBeDefined();
    expect(sumRow(kept.budgets[0]!.cells[keyOf("Finance", "6120")]!))
      .toBe(6000);
  });
});

describe("reasons and the rules", () => {
  const add = (text: string, by = A): BudgetsAction => ({ type:
    "bud-reason", year: 2026, cc: "Finance", account: "6120",
  period: "2026-10", text, by, on: DAY });

  it("a reason needs three characters and a budget in force", () => {
    expect(run(BUDGETS_INITIAL, add("ab"))).toBe(BUDGETS_INITIAL);
    const p = run(BUDGETS_INITIAL, add("Licence renewal"));
    expect(p.reasons).toHaveLength(1);
    expect(p.reasons[0]).toMatchObject({ state: "given", by: A,
      period: "2026-10", on: DAY });
    expect(run(BUDGETS_INITIAL,
      ({ ...add("Licence"), year: 2030 } as BudgetsAction)))
      .toBe(BUDGETS_INITIAL);
    expect(run(BUDGETS_INITIAL,
      ({ ...add("Licence"), period: "2027-01" } as BudgetsAction)))
      .toBe(BUDGETS_INITIAL);
  });

  it("is kept as a history: a newer one is added, none overwritten", () => {
    const p = run(BUDGETS_INITIAL, add("First reason"),
      add("Second reason", B));
    expect(p.reasons.map((r) => r.text)).toEqual(["First reason",
      "Second reason"]);
    expect(p.reasons[0]!.text).toBe("First reason");
  });

  it("with a second person, a reason waits and the author cannot sign",
    () => {
      let p = run(BUDGETS_INITIAL, { type: "bud-settings", by: A,
        settings: { ...DEFAULT_SETTINGS, reasonSignOff: true } });
      p = run(p, add("Licence renewal"));
      expect(p.reasons[0]!.state).toBe("waiting");
      const same = { type: "bud-reason-decide", id: "rsn-1", by: A,
        verdict: "sign-off", on: DAY } as const;
      expect(run(p, same)).toBe(p);
      const q = run(p, { ...same, by: B });
      expect(q.reasons[0]).toMatchObject({ state: "given", decidedBy: B });
      expect(run(p, { ...same, by: B, verdict: "decline", reason: "" }))
        .toBe(p);
      const d = run(p, { ...same, by: B, verdict: "decline",
        reason: "Not the right account" });
      expect(d.reasons[0]!.state).toBe("declined");
      expect(d.reasons[0]!.declineReason).toBe("Not the right account");
    });

  it("the rules are a whole percent 1 to 100 and a valid amount", () => {
    const set = (pct: number, minFils: number) => run(BUDGETS_INITIAL,
      { type: "bud-settings", by: A, settings: { pct, minFils,
        reasonSignOff: false } });
    expect(set(15, 250_000).settings).toMatchObject({ pct: 15,
      minFils: 250_000 });
    expect(set(0, 1)).toBe(BUDGETS_INITIAL);
    expect(set(101, 1)).toBe(BUDGETS_INITIAL);
    expect(set(10.5, 1)).toBe(BUDGETS_INITIAL);
    expect(set(10, -1)).toBe(BUDGETS_INITIAL);
  });
});
