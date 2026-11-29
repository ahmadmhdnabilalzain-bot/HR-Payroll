import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  ACCRUAL_RULE_TEMPLATES,
  SETTLEMENT_RELEASE_RULE,
  actuarialMovement,
  anniversaryOf,
  evaluateRule,
  fils,
  payrollAccrual,
  periodEnd,
  provisionTargets,
  rollProvision,
  scheduleAmount,
  scheduleGroups,
  settleAgainstProvision,
  swapSides,
  type AccrualPerson,
  type Balance,
  type PostingGroup,
  type PostingRule,
  type PostingTerm,
  type RuleLineOut,
  type Schedule,
} from "../src";

const RULE = (id: string): PostingRule =>
  ACCRUAL_RULE_TEMPLATES.find((r) => r.id === id)!;

const person = (o: Partial<AccrualPerson> = {}): AccrualPerson => ({
  ref: "p1", department: null, joiningDate: "2019-01-01",
  lastWorkingDate: null, basicMonthly: fils(10_000_00n),
  workerClass: "expat-full-time", unpaidLeaveDays: 0, leaveHalves: 0,
  ...o });

const one = (p: AccrualPerson, asOf: string,
  method: Parameters<typeof provisionTargets>[2] = "statutory-entitlement") =>
  provisionTargets([p], asOf, method);

/** Net debit less credit by account, over journal lines. */
function net(lines: readonly RuleLineOut[]): Map<string, bigint> {
  const m = new Map<string, bigint>();
  for (const l of lines) {
    m.set(l.accountCode, (m.get(l.accountCode) ?? 0n) + l.debit - l.credit);
  }
  return m;
}

const lines = (rule: PostingRule, event: PostingRule["event"],
  groups: PostingGroup[]): RuleLineOut[] => {
  const r = evaluateRule(rule, { event, groups });
  if (!r.ok) throw new Error(`${r.code} ${r.detail}`);
  return r.lines;
};

describe("computed entitlement, by the engine", () => {
  it("a 6-year employee on basic 10,000 is 135 days: AED 45,000", () => {
    const t = one(person(), "2024-12-31");
    expect(t.people[0]!.gratuity).toBe(45_000_00n);
    expect(t.flags).toEqual([]);
  });

  it("stops at two years' wage past the cap", () => {
    const t = one(person({ joiningDate: "1990-01-01" }), "2024-12-31");
    expect(t.people[0]!.gratuity).toBe(240_000_00n);
  });

  it("unpaid leave days shorten service", () => {
    const full = one(person(), "2024-12-31").people[0]!.gratuity;
    const less = one(person({ unpaidLeaveDays: 400 }), "2024-12-31")
      .people[0]!.gratuity;
    expect(less < full).toBe(true);
  });

  it("a UAE and a GCC national are named with a reason, month goes on",
    () => {
      const t = provisionTargets([
        person({ ref: "a", workerClass: "uae-national" }),
        person({ ref: "b", workerClass: "gcc-national" }),
        person({ ref: "c" })], "2024-12-31", "statutory-entitlement");
      expect(t.flags.map((f) => f.ref).sort()).toEqual(["a", "b"]);
      expect(t.flags.every((f) => f.reason.length > 0)).toBe(true);
      expect(t.people.find((x) => x.ref === "c")!.gratuity)
        .toBe(45_000_00n);
      expect(t.people.find((x) => x.ref === "a")!.gratuity).toBe(0n);
    });

  it("leave is valued at the pack's day rate, half days included", () => {
    const t = one(person({ leaveHalves: 21 }), "2024-12-31");
    expect(t.people[0]!.leave).toBe(
      (10_000_00n * 21n + 30n) / 60n);
  });

  it("under a year: nothing by statute, a straight line from joining",
    () => {
      const p = person({ joiningDate: "2024-07-01" });
      expect(one(p, "2024-12-31").people[0]!.gratuity).toBe(0n);
      const a = one(p, "2024-12-31", "accrue-from-joining")
        .people[0]!.gratuity;
      const b = one(p, "2025-03-31", "accrue-from-joining")
        .people[0]!.gratuity;
      expect(a > 0n && b > a).toBe(true);
      expect(anniversaryOf("2024-02-29", 1)).toBe("2025-02-28");
    });

  it("a leaver and a future joiner carry no target", () => {
    const t = provisionTargets([
      person({ ref: "l", lastWorkingDate: "2024-10-31" }),
      person({ ref: "f", joiningDate: "2025-01-01" })], "2024-12-31",
    "statutory-entitlement");
    expect(t.people.map((x) => x.gratuity)).toEqual([0n, 0n]);
  });
});

describe("the movement posts through the rule", () => {
  it("charges the rise by department, credits 2210, ties to closing",
    () => {
      const t = provisionTargets([person({ ref: "a", department: "d1" }),
        person({ ref: "b", department: "d1" }),
        person({ ref: "c", department: "d1" })], "2024-12-31",
      "statutory-entitlement");
      const roll = rollProvision(t, new Map());
      const ls = lines(RULE("accrual-provision"), "accrual-run",
        roll.groups);
      const n = net(ls);
      expect(n.get("5210")).toBe(135_000_00n);
      expect(n.get("2210")).toBe(-135_000_00n);
      expect(roll.closingTotal.gratuity).toBe(135_000_00n);
    });

  it("a fall comes back through the same rule, from the provision", () => {
    const open = new Map<string, Balance>([["a",
      { gratuity: 50_000_00n, leave: 0n }]]);
    const t = provisionTargets([person({ ref: "a" })], "2024-12-31",
      "statutory-entitlement");
    const roll = rollProvision(t, open);
    const n = net(lines(RULE("accrual-provision"), "accrual-run",
      roll.groups));
    expect(n.get("2210")).toBe(5_000_00n);
    expect(n.get("5210")).toBe(-5_000_00n);
  });

  it("the actuarial difference is its own movement", () => {
    expect(actuarialMovement(100n, 60n, 0n))
      .toEqual({ closing: 40n, up: 40n, down: 0n });
    expect(actuarialMovement(50n, 60n, 40n))
      .toEqual({ closing: -10n, up: 0n, down: 50n });
    const n = net(lines(RULE("accrual-actuarial"), "accrual-adjustment",
      [{ department: null, headcount: 0,
        terms: { "accrual.actuarial-up": 40n } }]));
    expect(n.get("5210")).toBe(40n);
  });
});

const amt = fc.bigInt({ min: 0n, max: 5_000_000_00n });
const pair = fc.record({ g: amt, l: amt });

describe("properties: provision and release net to the settlement", () => {
  it("expense over the life plus the release equals what is paid",
    () => {
      fc.assert(fc.property(fc.array(pair, { minLength: 1, maxLength: 8 }),
        pair, (months, settle) => {
          let open = new Map<string, Balance>();
          let expense = 0n;
          let provision = 0n;
          let leaveExpense = 0n;
          let leaveProv = 0n;
          for (const m of months) {
            const roll = rollProvision({ asOf: "x", method:
              "statutory-entitlement", flags: [], people: [{ ref: "p",
              department: null, gratuity: m.g, leave: m.l,
              outcome: "paid" }] }, open);
            if (roll.groups.every((g) => Object.keys(g.terms).length
              === 0)) {
              open = roll.closing;
              continue;
            }
            const ls = lines(RULE("accrual-provision"), "accrual-run",
              roll.groups);
            const n = net(ls);
            expense += n.get("5210") ?? 0n;
            provision -= n.get("2210") ?? 0n;
            leaveExpense += n.get("5220") ?? 0n;
            leaveProv -= n.get("2220") ?? 0n;
            open = roll.closing;
          }
          const held = open.get("p") ?? { gratuity: 0n, leave: 0n };
          expect(provision).toBe(held.gratuity);
          expect(leaveProv).toBe(held.leave);
          const r = settleAgainstProvision(settle.g, settle.l, held);
          const terms: Partial<Record<PostingTerm, bigint>> = {
            "settlement.gratuity": settle.g, "settlement.leave": settle.l,
            "settlement.net": settle.g + settle.l,
            "provision.gratuity-held": r.gratuityHeld,
            "provision.leave-held": r.leaveHeld,
            "settlement.gratuity-short": r.gratuityShort,
            "settlement.gratuity-over": r.gratuityOver,
            "settlement.leave-short": r.leaveShort,
            "settlement.leave-over": r.leaveOver };
          if (settle.g + settle.l === 0n && held.gratuity === 0n &&
            held.leave === 0n) return;
          const e = evaluateRule(SETTLEMENT_RELEASE_RULE, {
            event: "final-settlement", groups: [{ department: null,
              headcount: 1, terms }] });
          if (!e.ok) throw new Error(`${e.code} ${e.detail}`);
          const n = net(e.lines);
          // The settlement pays g + l through 2110 ...
          expect(-(n.get("2110") ?? 0n)).toBe(settle.g + settle.l);
          // ... the provision is gone ...
          expect((n.get("2210") ?? 0n)).toBe(held.gratuity);
          expect((n.get("2220") ?? 0n)).toBe(held.leave);
          // ... and the expense of the whole life is what was paid.
          expect(expense + (n.get("5210") ?? 0n)).toBe(settle.g);
          expect(leaveExpense + (n.get("5220") ?? 0n)).toBe(settle.l);
        }), { numRuns: 300 });
    });

  it("a settlement with nothing held is the old journal", () => {
    const r = settleAgainstProvision(12_000_00n, 3_000_00n,
      { gratuity: 0n, leave: 0n });
    expect(r).toMatchObject({ gratuityShort: 12_000_00n,
      leaveShort: 3_000_00n, gratuityHeld: 0n, gratuityOver: 0n });
  });

  it("a rule that drops a held provision is refused, not ignored", () => {
    const v1 = { ...SETTLEMENT_RELEASE_RULE, version: 1,
      lines: SETTLEMENT_RELEASE_RULE.lines.filter((l) =>
        !l.term.startsWith("provision.")) };
    const e = evaluateRule(v1, { event: "final-settlement", groups: [{
      department: null, headcount: 1, terms: {
        "provision.gratuity-held": 5n, "settlement.gratuity-short": 5n,
        "settlement.net": 10n, "settlement.gratuity-over": 0n } }] });
    expect(e).toMatchObject({ ok: false, code: "UNUSED_TERM" });
  });
});

const dept = fc.constantFrom<string | null>("d1", "d2", null);
const pay = fc.record({ b: amt, h: amt, o: amt });

describe("properties: an accrual and its reversal net to zero", () => {
  it("payroll accrual mirrors to nothing on every account", () => {
    fc.assert(fc.property(fc.array(fc.record({ d: dept, p: pay }),
      { minLength: 1, maxLength: 12 }), (rows) => {
      const people = rows.map((r, i) => ({ ref: `p${i}`,
        department: r.d, joiningDate: "2020-01-01",
        lastWorkingDate: null, components: [
          { term: "earnings.basic" as PostingTerm, amount: r.p.b },
          { term: "earnings.housing-transport" as PostingTerm,
            amount: r.p.h },
          { term: "earnings.overtime" as PostingTerm, amount: r.p.o }] }));
      const a = payrollAccrual(people, "2025-01", "2025-01-01",
        "2025-01-31");
      if (a.total === 0n) return;
      const ls = lines(RULE("payroll-accrual"), "payroll-accrual",
        a.groups);
      const back = swapSides(ls);
      const both = net([...ls, ...back]);
      for (const v of both.values()) expect(v).toBe(0n);
      expect(net(ls).get("2110")).toBe(-a.total);
    }), { numRuns: 200 });
  });

  it("a part-month person is named and left out", () => {
    const a = payrollAccrual([{ ref: "j", department: null,
      joiningDate: "2025-01-15", lastWorkingDate: null, components: [
        { term: "earnings.basic", amount: 1000n }] }], "2025-01",
    "2025-01-01", "2025-01-31");
    expect(a.skipped).toHaveLength(1);
    expect(a.total).toBe(0n);
  });

  it("accrued schedules reverse to nothing too", () => {
    fc.assert(fc.property(fc.array(fc.record({
      klass: fc.constantFrom("software" as const,
        "medical-insurance" as const, "government-fees" as const),
      amount: fc.bigInt({ min: 1n, max: 9_000_000n }) }),
    { minLength: 1, maxLength: 6 }), (items) => {
      const ls = lines(RULE("expense-accrual"), "expense-accrual",
        scheduleGroups(items));
      const n = net([...ls, ...swapSides(ls)]);
      for (const v of n.values()) expect(v).toBe(0n);
      expect(net(ls).get("2020")).toBe(-items.reduce((s, i) =>
        s + i.amount, 0n));
    }), { numRuns: 200 });
  });
});

describe("properties: a prepaid amount is released in full, once", () => {
  it("the months add up to the amount, none negative", () => {
    fc.assert(fc.property(fc.bigInt({ min: 1n, max: 90_000_000_00n }),
      fc.integer({ min: 1, max: 120 }), (amount, months) => {
        const s: Schedule = { id: "s", kind: "prepaid", klass: "software",
          amount, startPeriod: "2025-11", months };
        let sum = 0n;
        for (let k = -2; k < months + 3; k++) {
          const y = 2025 + Math.floor((10 + k) / 12);
          const m = ((10 + k) % 12 + 12) % 12 + 1;
          const a = scheduleAmount(s, `${y}-${String(m).padStart(2,
            "0")}`);
          expect(a >= 0n).toBe(true);
          sum += a;
        }
        expect(sum).toBe(amount);
      }), { numRuns: 300 });
  });

  it("the release debits the class account and credits 1120", () => {
    const n = net(lines(RULE("prepaid-release"), "prepayment-release",
      scheduleGroups([{ klass: "software", amount: 1000n },
        { klass: "medical-insurance", amount: 500n }])));
    expect(n.get("6120")).toBe(1000n);
    expect(n.get("5310")).toBe(500n);
    expect(n.get("1120")).toBe(-1500n);
  });
});

describe("properties: the movement closes to the targets", () => {
  it("opening plus up less down is the closing, per balance", () => {
    fc.assert(fc.property(
      fc.array(fc.record({ g: amt, l: amt, og: amt, ol: amt }),
        { minLength: 1, maxLength: 10 }), (rows) => {
        const open = new Map<string, Balance>();
        const people = rows.map((r, i) => {
          open.set(`p${i}`, { gratuity: r.og, leave: r.ol });
          return { ref: `p${i}`, department: "d", gratuity: r.g,
            leave: r.l, outcome: "paid" as const };
        });
        const roll = rollProvision({ asOf: "x", method:
          "statutory-entitlement", flags: [], people }, open);
        expect(roll.opening.gratuity + roll.up.gratuity -
          roll.down.gratuity).toBe(roll.closingTotal.gratuity);
        expect(roll.opening.leave + roll.up.leave - roll.down.leave)
          .toBe(roll.closingTotal.leave);
      }), { numRuns: 200 });
  });

  it("the period end is the last day of the month", () => {
    expect(periodEnd("2024-02")).toBe("2024-02-29");
    expect(periodEnd("2025-12")).toBe("2025-12-31");
  });
});
