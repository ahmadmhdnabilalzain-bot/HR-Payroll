import { describe, expect, it } from "vitest";
import {
  computeDews,
  computeDifcGratuity,
  DEWS_NATIONAL_REASON,
  DEWS_PACKS,
  DEWS_UNCONFIRMED_REASON,
  DEWS_USED_KEYS,
  fils,
  type DewsInput,
  type RuleParam,
  type RulePack,
  unconfirmedUse,
} from "../src";

/**
 * A DEWS value not confirmed on an official page is never used: the
 * figure is Not computed, with a reason and no amount.
 */
const UNSOURCED: RuleParam = { value: null, status: "unsourced",
  source: null };

const withParam = (key: string, p: RuleParam): RulePack => ({
  ...DEWS_PACKS[0]!,
  params: { ...DEWS_PACKS[0]!.params, [key]: p },
}) as RulePack;

const base = (over: Partial<DewsInput> = {}): DewsInput => ({ year: 2026,
  month: 10, worker: "expat", joiningDate: "2023-03-01",
  leavingDate: null, monthlyBasic: fils(1000000n),
  monthlyWage: fils(1500000n), ...over });

describe("DEWS source gate", () => {
  it("finds no unconfirmed value in the default pack", () => {
    expect(unconfirmedUse(DEWS_PACKS[0]!, DEWS_USED_KEYS)).toBeNull();
  });

  it("gives Not computed, and no number, for an unconfirmed rate", () => {
    const pack = withParam("dewsFirstTierBps", UNSOURCED);
    const r = computeDews(base(), pack).value;
    expect(r.status).toBe("not-computed");
    expect(r.amount).toBe(0n);
    expect(r.rateBps).toBeNull();
    expect(r.base).toBe(0n);
    expect(r.reason).toBe(DEWS_UNCONFIRMED_REASON);
  });

  it("gives Not computed when the due day is unconfirmed", () => {
    const pack = withParam("dewsDueDay", UNSOURCED);
    const r = computeDews(base(), pack).value;
    expect(r.status).toBe("not-computed");
    expect(r.amount).toBe(0n);
    expect(r.dueBy).toBe("");
  });

  it("names the first unconfirmed key in its trace", () => {
    const pack = withParam("dewsLaterTierBps", UNSOURCED);
    const line = computeDews(base(), pack).trace.find((l) =>
      l.id === "dews.not-computed");
    expect(line?.inputs.value).toBe("dewsLaterTierBps");
    expect(line?.result).toBe("not computed");
  });

  it("keeps the national reason for nationals", () => {
    const r = computeDews(base({ worker: "uae-national" })).value;
    expect(r.status).toBe("not-computed");
    expect(r.reason).toBe(DEWS_NATIONAL_REASON);
  });

  it("does not gate DEWS on the gratuity floor key", () => {
    const pack = withParam("gratuityBasicFloorBps", UNSOURCED);
    expect(unconfirmedUse(pack, DEWS_USED_KEYS)).toBeNull();
    expect(computeDews(base(), pack).value.status).toBe("computed");
  });
});

describe("gratuity basic floor source", () => {
  it("reads its own 66(3)(a) key, not the DEWS monthly floor", () => {
    const gbase = { joiningDate: "2015-01-01",
      terminationDate: "2026-06-30", monthlyBasic: fils(400000n),
      monthlyWage: fils(1500000n) };
    const normal = computeDifcGratuity(gbase).value.amount;
    const noMonthly = withParam("dewsBasicFloorBps", UNSOURCED);
    expect(computeDifcGratuity(gbase, noMonthly).value.amount)
      .toBe(normal);
  });

  it("applies the annual-wage floor from its own key", () => {
    const gbase = { joiningDate: "2015-01-01",
      terminationDate: "2026-06-30", monthlyBasic: fils(400000n),
      monthlyWage: fils(1500000n) };
    const higher = withParam("gratuityBasicFloorBps",
      { value: 9000, status: "official", source: DEWS_PACKS[0]!
        .params.gratuityBasicFloorBps!.source }) as RulePack;
    expect(computeDifcGratuity(gbase, higher).value.amount)
      .not.toBe(computeDifcGratuity(gbase).value.amount);
  });
});
