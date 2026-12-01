import { fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { generateSif, type SifBatch } from "../src/generate";
import { generateSifWithAccountSplits } from "../src/account-split-file";
import { defaultLayout as L } from "../src/layout";

// Fictional data: one employee with an odd-fils net of 933,730.94 (the
// demo's headline figure, in fils), all paid as fixed pay (no EVP).
const NET = 93373094n;
const batch: SifBatch = {
  employerId: "123456",
  bankRoutingCode: "802420101",
  createdDate: "2016-01-26",
  createdTime: "113000",
  month: { year: 2016, month: 1 },
  employees: [{
    edr: {
      personId: "915012345663",
      routingCode: "802420101",
      account: "AE160240043520123456701",
      payStart: "2016-01-01",
      payEnd: "2016-01-31",
      days: 31,
      fixed: fils(NET),
      variable: fils(0n),
      unpaidLeaveDays: 0,
    },
  }],
};
const PERSON = "915012345663";
const acct = (n: number) => ({ routingCode: "802420101",
  account: `AE49033100000001234567${n}` });

/** The fils of each EDR line's fixed and variable amounts in a file. */
function edrFils(lines: readonly string[]): bigint[] {
  return lines.filter((l) => l.startsWith("EDR,")).flatMap((l) => {
    const f = l.split(",");
    return [f[7]!, f[8]!].map((x) => BigInt(x.replace(/\D/g, "")));
  });
}
const sumOf = (xs: readonly bigint[]) => xs.reduce((a, b) => a + b, 0n);

describe("split files total the single file to the fils", () => {
  const single = generateSif(batch, L);

  it("the single file carries the net in whole fils", () => {
    expect(single.total).toBe(fils(NET));
    expect(sumOf(edrFils(single.lines))).toBe(NET);
  });

  it("three accounts: the EDR amounts add to the single file total", () => {
    const r = generateSifWithAccountSplits(batch, {
      [PERSON]: [
        { ...acct(1), amount: fils(33_333_333n) },
        { ...acct(2), amount: fils(33_333_333n) },
        { ...acct(3), amount: fils(NET - 66_666_666n) },
      ],
    }, L);
    expect(r.lines.filter((l) => l.startsWith("EDR,"))).toHaveLength(3);
    expect(sumOf(edrFils(r.lines))).toBe(single.total);
    expect(r.total).toBe(single.total);
  });

  it("odd fils on every account still add to the file total", () => {
    const shares = [1n, 99n, 4_321n, NET - 4_421n];
    const r = generateSifWithAccountSplits(batch, {
      [PERSON]: shares.map((amount, i) => ({ ...acct(i),
        amount: fils(amount) })),
    }, L);
    expect(sumOf(shares)).toBe(NET);
    expect(sumOf(edrFils(r.lines))).toBe(single.total);
    expect(r.total).toBe(single.total);
  });

  it("the control record carries the same total and the EDR count", () => {
    const r = generateSifWithAccountSplits(batch, {
      [PERSON]: [
        { ...acct(1), amount: fils(60_000_001n) },
        { ...acct(2), amount: fils(NET - 60_000_001n) },
      ],
    }, L);
    const scr = r.lines[r.lines.length - 1]!.split(",");
    expect(scr[0]).toBe("SCR");
    expect(BigInt(scr[7]!.replace(/\D/g, ""))).toBe(NET);
    expect(scr[6]).toBe("2");
  });
});
