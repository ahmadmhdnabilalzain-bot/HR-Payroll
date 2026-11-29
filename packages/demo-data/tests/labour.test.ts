import { afterEach, describe, expect, it } from "vitest";
import { labourSeed } from "../src/labour";
import { activateWorkforce } from "../src/workforce";

/**
 * The labour seeds (site crews and trades) belong to the contractor
 * workforce only; every other workforce gets empty lists.
 */
afterEach(() => activateWorkforce("default"));

describe("labour seeds", () => {
  it("the default and insurer workforces carry no crew data", () => {
    for (const id of ["default", "insurer"] as const) {
      activateWorkforce(id);
      expect(labourSeed()).toEqual({ crews: [], trades: [],
        personTrades: {} });
    }
  });

  it("the contractor's crews are whole and name no one twice", () => {
    const w = activateWorkforce("construction");
    const seed = labourSeed();
    expect(seed.crews).toHaveLength(3);
    const ids = seed.crews.flatMap((c) => [c.leadId, ...c.memberIds]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(w.seed.staff.length).toBeGreaterThanOrEqual(ids.length);
    for (const id of ids) expect(id).toMatch(/^emp-0\d\d$/);
    for (const c of seed.crews) {
      expect(c.memberIds.length).toBeGreaterThan(0);
      expect(c.name).not.toMatch(/bank|zarqan|najma/i);
    }
  });

  it("every trade held is a listed trade, and trade ids are unique", () => {
    activateWorkforce("construction");
    const seed = labourSeed();
    const trades = seed.trades.map((t) => t.id);
    expect(new Set(trades).size).toBe(trades.length);
    for (const t of Object.values(seed.personTrades)) {
      expect(trades).toContain(t);
    }
    expect(JSON.stringify(seed)).not.toMatch(/AED|salary|wage|rate/i);
  });
});
