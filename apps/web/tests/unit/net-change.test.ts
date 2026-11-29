import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { breakdown, sumEffects, type Line, type SlipLines }
  from "../../src/netchange/breakdown";

const line = (kind: string, amount: number, label = kind): Line =>
  ({ kind, label, amount: fils(BigInt(amount)) });
const slip = (e: Line[], d: Line[]): SlipLines => ({ earnings: e,
  deductions: d, net: fils(e.reduce((n, x) => n + x.amount, 0n) -
    d.reduce((n, x) => n + x.amount, 0n)) });

describe("what changed in net pay", () => {
  it("names each moved line and its effect on net", () => {
    const before = slip([line("basic", 1000), line("housing", 400)],
      [line("gpssa", 100)]);
    const now = slip([line("basic", 1000), line("housing", 400),
      line("overtime", 250)], [line("gpssa", 100), line("loan", 300)]);
    const out = breakdown(now, before)!;
    expect(out.map((x) => [x.words, x.effect])).toEqual([
      ["Loan repayment", -300n], ["Overtime", 250n]]);
    expect(sumEffects(out)).toBe(now.net - before.net);
  });

  it("a deduction that fell raises net", () => {
    const out = breakdown(slip([line("basic", 1000)], [line("loan", 100)]),
      slip([line("basic", 1000)], [line("loan", 300)]))!;
    expect(out[0]!.effect).toBe(200n);
  });

  it("nothing to compare with: null; nothing moved: empty", () => {
    const s = slip([line("basic", 1000)], []);
    expect(breakdown(s, null)).toBeNull();
    expect(breakdown(s, s)).toEqual([]);
  });

  it("for every person on the run the lines add up to the change", () => {
    const run = buildRunSource().at({});
    let compared = 0;
    run.people.forEach((p) => {
      if (p.prevNet === null) {
        expect(p.breakdown).toBeNull();
        return;
      }
      compared += 1;
      expect(sumEffects(p.breakdown!)).toBe(p.change);
    });
    expect(compared).toBeGreaterThan(20);
  });
});
