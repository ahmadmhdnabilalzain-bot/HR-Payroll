import { EngineError, fils } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { generateSif, type SifBatch } from "../src/generate";
import { generateSifWithAccountSplits } from "../src/account-split-file";
import { defaultLayout as L } from "../src/layout";

// Fictional data: one employee, net 6,500.00 (fixed 4,000 + variable
// 2,500), no EVP needed when variable is paid as fixed in the splits.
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
      fixed: fils(400000n),
      variable: fils(0n),
      unpaidLeaveDays: 0,
    },
  }],
};

const MAIN = { routingCode: "802420101", account: "AE160240043520123456701" };
const SAVINGS = { routingCode: "802420101",
  account: "AE490331000000012345679" };

describe("generateSifWithAccountSplits", () => {
  it("with no splits, the file is byte-identical to generateSif", () => {
    const plain = generateSif(batch, L);
    const same = generateSifWithAccountSplits(batch, {}, L);
    expect(same.text).toBe(plain.text);
    expect(same.fileName).toBe(plain.fileName);
    expect(same.total).toBe(plain.total);
  });

  it("writes one EDR per account and the total does not change", () => {
    const before = generateSif(batch, L);
    const r = generateSifWithAccountSplits(batch, {
      "915012345663": [
        { ...MAIN, amount: fils(350000n) },
        { ...SAVINGS, amount: fils(50000n) },
      ],
    }, L);
    const edrs = r.lines.filter((l) => l.startsWith("EDR,"));
    expect(edrs).toHaveLength(2);
    expect(edrs[0]).toContain("AE160240043520123456701");
    expect(edrs[1]).toContain("AE490331000000012345679");
    expect(r.total).toBe(before.total);
    expect(r.total).toBe(fils(400000n));
    const scr = r.lines[r.lines.length - 1]!;
    expect(scr.startsWith("SCR,")).toBe(true);
  });

  it("refuses split lines that do not add up to the net", () => {
    let code = "NONE";
    try {
      generateSifWithAccountSplits(batch, {
        "915012345663": [{ ...MAIN, amount: fils(350000n) }],
      }, L);
    } catch (e) {
      if (e instanceof EngineError) code = e.code;
    }
    expect(code).toBe("SPLIT_SUM_MISMATCH");
  });
});
