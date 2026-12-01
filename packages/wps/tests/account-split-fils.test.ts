import { EngineError, fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { generateSifWithAccountSplits } from "../src/account-split-file";
import { generateSif, type SifBatch, type SifEmployee }
  from "../src/generate";
import { defaultLayout as L } from "../src/layout";

// Fictional data. These cases add to account-split-totals.test.ts: the
// no-split output is the single file byte for byte, a person with
// variable pay still totals, an unsplit colleague is untouched, and a
// split that does not add to the net is refused.
const NET = 93373094n;
const PERSON = "915012345663";
const OTHER = "915012345664";
const acct = (n: number) => ({ routingCode: "802420101",
  account: `AE49033100000001234567${n}` });

const edr = (personId: string, fixed: bigint, variable: bigint) => ({
  personId, routingCode: "802420101", account: "AE160240043520123456701",
  payStart: "2016-01-01", payEnd: "2016-01-31", days: 31,
  fixed: fils(fixed), variable: fils(variable), unpaidLeaveDays: 0,
});

const evp = (personId: string) => ({ personId, routingCode: "802420101",
  housing: fils(0n), conveyance: fils(0n), medical: fils(0n),
  passage: fils(0n), overtime: fils(0n), otherAllowances: fils(0n),
  leaveEncashment: fils(0n) });

const batch = (employees: SifEmployee[]): SifBatch => ({
  employerId: "123456", bankRoutingCode: "802420101",
  createdDate: "2016-01-26", createdTime: "113000",
  month: { year: 2016, month: 1 }, employees,
});

/** The fixed and variable fils of each EDR line, in file order. */
function edrFils(lines: readonly string[]): bigint[] {
  return lines.filter((l) => l.startsWith("EDR,")).flatMap((l) => {
    const f = l.split(",");
    return [f[7]!, f[8]!].map((x) => BigInt(x.replace(/\D/g, "")));
  });
}
const sumOf = (xs: readonly bigint[]) => xs.reduce((a, b) => a + b, 0n);

/** The engine code a call refuses with, or null when it does not. */
function refusalOf(run: () => unknown): string | null {
  try {
    run();
    return null;
  } catch (e) {
    return e instanceof EngineError ? e.code : "not an EngineError";
  }
}

describe("the split file with no split is the single file", () => {
  it("the same text, lines and total, byte for byte", () => {
    const b = batch([{ edr: edr(PERSON, NET, 0n) }]);
    expect(generateSifWithAccountSplits(b, {}, L))
      .toEqual(generateSif(b, L));
  });
});

describe("split files total the single file to the fils, more cases", () => {
  it("a person with variable pay: the split still totals the net", () => {
    const b = batch([{ edr: edr(PERSON, NET - 1_000_000n, 1_000_000n),
      evp: evp(PERSON) }]);
    const single = generateSif(b, L);
    const r = generateSifWithAccountSplits(b, {
      [PERSON]: [{ ...acct(1), amount: fils(1_000_001n) },
        { ...acct(2), amount: fils(NET - 1_000_001n) }],
    }, L);
    expect(r.total).toBe(single.total);
    expect(sumOf(edrFils(r.lines))).toBe(NET);
  });

  it("an unsplit colleague keeps its one line and the total holds", () => {
    const b = batch([{ edr: edr(PERSON, NET, 0n) },
      { edr: edr(OTHER, 50_000n, 0n) }]);
    const single = generateSif(b, L);
    const r = generateSifWithAccountSplits(b, {
      [PERSON]: [{ ...acct(1), amount: fils(NET - 7n) },
        { ...acct(2), amount: fils(7n) }],
    }, L);
    const edrOf = (ls: readonly string[]) =>
      ls.filter((l) => l.startsWith("EDR,") && l.includes(OTHER));
    expect(edrOf(r.lines)).toEqual(edrOf(single.lines));
    expect(r.lines.filter((l) => l.startsWith("EDR,"))).toHaveLength(3);
    expect(sumOf(edrFils(r.lines))).toBe(single.total);
  });
});

describe("a split that does not add to the net is refused", () => {
  const b = batch([{ edr: edr(PERSON, NET, 0n) }]);

  it("one fils short of the net is refused", () => {
    expect(refusalOf(() => generateSifWithAccountSplits(b, {
      [PERSON]: [{ ...acct(1), amount: fils(NET - 1n) }],
    }, L))).toBe("SPLIT_SUM_MISMATCH");
  });

  it("a zero account line is refused even when the sum is right", () => {
    expect(refusalOf(() => generateSifWithAccountSplits(b, {
      [PERSON]: [{ ...acct(1), amount: fils(0n) },
        { ...acct(2), amount: fils(NET) }],
    }, L))).toBe("SPLIT_SUM_MISMATCH");
  });

  it("a split for someone not in the batch is refused", () => {
    expect(refusalOf(() => generateSifWithAccountSplits(b, {
      [OTHER]: [{ ...acct(1), amount: fils(NET) }],
    }, L))).toBe("SPLIT_UNKNOWN_PERSON");
  });
});
