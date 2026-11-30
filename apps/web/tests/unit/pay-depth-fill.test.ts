import { describe, expect, it } from "vitest";
import { contractProblems } from "../../src/components/explain";
import { buildPayView } from "../../src/demo/data/pay";
import { EARLIER } from "../../src/otherpay/earlier";
import { AR, EN } from "../../src/otherpay/words";

const view = buildPayView();
const DEMO_DAY = "2026-10-27";

describe("pay screens filled with fictional records", () => {
  it("loans: five records, every state, a dated schedule each", () => {
    expect(view.loans.map((l) => `${l.ref}:${l.status}`)).toEqual([
      "LN-2041:active", "LN-1880:closed", "ADV-1007:starts",
      "LN-1795:closed", "ADV-0962:closed"]);
    for (const l of view.loans) {
      expect(l.schedule.length).toBeGreaterThan(0);
      expect(l.schedule.reduce((n, r) => n + r.amount, 0n))
        .toBe(l.principal);
    }
  });

  it("the capped loan shows its smaller instalment first", () => {
    const l = view.loans.find((x) => x.ref === "LN-2041")!;
    expect(l.schedule[0]!.state).toBe("this-run");
    expect(l.schedule[0]!.amount).toBeLessThan(l.instalment);
    expect(l.explainId).not.toBeNull();
  });

  it("corrections: two pending, three paid earlier, two declined", () => {
    expect(view.corrections).toHaveLength(2);
    expect(view.earlierCorrections.map((x) => x.status)).toEqual(
      ["paid", "paid", "paid", "declined", "declined"]);
    for (const x of view.earlierCorrections) {
      expect(x.decidedOn <= DEMO_DAY).toBe(true);
    }
    expect(view.earlierCorrections.map((x) => x.explanation)
      .flatMap(contractProblems)).toEqual([]);
  });

  it("other payments: paid and declined examples, none in the state",
    () => {
      expect(EARLIER.filter((x) => x.state === "paid")).toHaveLength(5);
      expect(EARLIER.filter((x) => x.state === "declined"))
        .toHaveLength(2);
      expect(new Set(EARLIER.map((x) => x.type))).toEqual(
        new Set(["bonus", "commission", "reimbursement",
          "rectification"]));
      for (const x of EARLIER) {
        expect(x.on <= DEMO_DAY).toBe(true);
        expect(Number.isSafeInteger(x.amount) && x.amount > 0).toBe(true);
        expect(x.ref === null).toBe(x.state === "declined");
        expect(x.why === null).toBe(x.state === "paid");
        expect(EN[x.note]).toBeTruthy();
        expect(AR[x.note]).toBeTruthy();
      }
    });
});
