import { describe, expect, it } from "vitest";
import { rechargeJournals } from "../../src/entities/ic";

describe("recharge journal memos", () => {
  it("name the other entity, never its internal id", () => {
    const js = rechargeJournals({ rates: [], voids: [], edits: [] },
      { from: "e-bank", to: "e-digital", date: "2026-10-23", ccy: "AED",
        amount: 10_000n, memo: "Shared services" }, "IC-T001");
    expect(js[0]!.memo).toBe(
      "Shared services (charged to Zarqan Digital Services FZ-LLC)");
    expect(js[1]!.memo).toBe(
      "Shared services (charged by Zarqan Demo Bank)");
    expect(js.map((j) => j.memo).join()).not.toMatch(/\be-[a-z]+\b/);
  });
});
