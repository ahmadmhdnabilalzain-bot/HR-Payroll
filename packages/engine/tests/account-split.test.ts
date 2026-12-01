import { describe, expect, it } from "vitest";
import { EngineError, fils } from "../src";
import {
  accountProblems,
  splitAcrossAccounts,
  sumsToNet,
  uaeIbanProblems,
  type AccountShare,
} from "../src/payroll/account-split";

const NET = fils(933_730_94n);

const fixed = (id: string, amount: bigint): AccountShare =>
  ({ id, kind: "fixed", amount: fils(amount) });
const pct = (id: string, basisPoints: bigint): AccountShare =>
  ({ id, kind: "percent", basisPoints });

function refusal(f: () => unknown): string {
  try {
    f();
  } catch (e) {
    if (e instanceof EngineError) return e.code;
    throw e;
  }
  return "no error";
}

describe("splitAcrossAccounts", () => {
  it("a fixed extra account and a main account add back to the net", () => {
    const lines = splitAcrossAccounts(NET, "main",
      [fixed("savings", 500_00n)]);
    expect(lines.map((l) => [l.id, l.amount])).toEqual([
      ["main", fils(933_230_94n)],
      ["savings", fils(500_00n)],
    ]);
    expect(lines[0]!.main).toBe(true);
    expect(sumsToNet(NET, lines)).toBe(true);
  });

  it("percent extras round half up to the fils and main takes the rest",
    () => {
      const lines = splitAcrossAccounts(NET, "main",
        [pct("a", 2500n), pct("b", 1000n)]);
      // 933,730.94 x 25% = 233,432.735 -> 233,432.74 (half up)
      // 933,730.94 x 10% = 93,373.094 -> 93,373.09
      expect(lines.find((l) => l.id === "a")!.amount)
        .toBe(fils(233_432_74n));
      expect(lines.find((l) => l.id === "b")!.amount)
        .toBe(fils(93_373_09n));
      expect(sumsToNet(NET, lines)).toBe(true);
    });

  it("mixes fixed and percent and still sums to the net exactly", () => {
    const lines = splitAcrossAccounts(fils(1_00n), "main",
      [fixed("x", 33n), pct("y", 3333n)]);
    expect(lines.reduce((s, l) => s + l.amount, 0n)).toBe(100n);
    expect(sumsToNet(fils(1_00n), lines)).toBe(true);
  });

  it("refuses a fixed amount above the net", () => {
    expect(refusal(() => splitAcrossAccounts(NET, "main",
      [fixed("a", NET + 1n)]))).toBe("SPLIT_FIXED_OVER_NET");
  });

  it("refuses a percent above 100", () => {
    expect(refusal(() => splitAcrossAccounts(NET, "main",
      [pct("a", 10001n)]))).toBe("SPLIT_PERCENT_RANGE");
  });

  it("refuses percents that add up to more than 100", () => {
    expect(refusal(() => splitAcrossAccounts(NET, "main",
      [pct("a", 6000n), pct("b", 5000n)])))
      .toBe("SPLIT_PERCENT_OVER_100");
  });

  it("refuses extras that would take all of the net", () => {
    expect(refusal(() => splitAcrossAccounts(NET, "main",
      [fixed("a", NET - 1n), fixed("b", 1n)])))
      .toBe("SPLIT_OVER_NET");
  });

  it("refuses no extra account, a repeat, and a zero amount", () => {
    expect(refusal(() => splitAcrossAccounts(NET, "main", [])))
      .toBe("SPLIT_NO_EXTRA");
    expect(refusal(() => splitAcrossAccounts(NET, "main",
      [fixed("main", 1n)]))).toBe("SPLIT_DUPLICATE_ACCOUNT");
    expect(refusal(() => splitAcrossAccounts(NET, "main",
      [fixed("a", 0n)]))).toBe("SPLIT_FIXED_NOT_POSITIVE");
  });
});

// A fictional UAE IBAN with valid check digits: AE76, bank 033.
const GOOD = "AE760331000000012345678";

describe("uaeIbanProblems", () => {
  it("accepts a fictional UAE IBAN with valid check digits", () => {
    expect(uaeIbanProblems(GOOD)).toEqual([]);
    expect(uaeIbanProblems("AE490331000000012345679")).toEqual([]);
  });

  it("refuses a wrong check digit", () => {
    expect(uaeIbanProblems("AE760331000000012345679"))
      .toEqual(["IBAN_CHECKSUM"]);
  });

  it("refuses the wrong length and the wrong country", () => {
    expect(uaeIbanProblems(GOOD.slice(0, 22))).toEqual(["IBAN_LENGTH"]);
    expect(uaeIbanProblems("GB" + GOOD.slice(2))).toEqual(["IBAN_COUNTRY"]);
  });

  it("refuses a letter in the digits and a lowercase country", () => {
    expect(uaeIbanProblems(GOOD.slice(0, 22) + "X"))
      .toEqual(["IBAN_FORMAT"]);
    expect(uaeIbanProblems(GOOD.toLowerCase())).not.toEqual([]);
  });
});

describe("accountProblems", () => {
  it("needs the holder and the bank name as well as a valid IBAN", () => {
    expect(accountProblems({ iban: GOOD, holderName: "Layla Demo",
      bankName: "Zarqan Demo Bank" })).toEqual([]);
    expect(accountProblems({ iban: GOOD, holderName: " ",
      bankName: "" })).toEqual(["HOLDER_REQUIRED", "BANK_REQUIRED"]);
  });
});
