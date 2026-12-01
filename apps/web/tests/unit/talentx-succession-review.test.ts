import { describe, expect, it } from "vitest";
import { isIsoDate, isOverdue, refusal, replay, type SuccEvent }
  from "../../src/talentx/succession/model";
import { SEED } from "../../src/talentx/succession/seed";

const TODAY = "2026-10-27";
const st = { by: "emp-028", role: "hr" as const, on: TODAY };
const ev = (p: SuccEvent["p"]): SuccEvent => ({ id: "t", stamp: st, p,
  undone: false });

describe("review dates", () => {
  it("reads a real calendar date and nothing else", () => {
    expect(isIsoDate("2026-10-27")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("2026-04-31")).toBe(false);
    expect(isIsoDate("27/10/2026")).toBe(false);
    expect(isIsoDate("")).toBe(false);
  });

  it("is overdue only when the date is before today", () => {
    expect(isOverdue("2026-10-26", TODAY)).toBe(true);
    expect(isOverdue(TODAY, TODAY)).toBe(false);
    expect(isOverdue("2026-11-30", TODAY)).toBe(false);
    expect(isOverdue(null, TODAY)).toBe(false);
  });

  it("the seed has one overdue pool and one not yet due", () => {
    const v = replay(SEED, []);
    const byName = (n: string) => v.pools.find((p) => p.name === n)!;
    expect(isOverdue(byName("Future branch managers").review ?? null, TODAY))
      .toBe(true);
    expect(isOverdue(byName("Finance leaders").review ?? null, TODAY))
      .toBe(false);
  });

  it("a pool with no date is not overdue, and a date can be set", () => {
    const v0 = replay([], [ev({ kind: "pool", name: "Tellers", purpose: "" })]);
    const id = v0.pools[0]!.id;
    expect(v0.pools[0]!.review).toBeNull();
    const v1 = replay([], [
      { ...ev({ kind: "review", poolId: id, due: "2026-09-01" }), id: "r1" },
      { ...ev({ kind: "pool", name: "Tellers", purpose: "" }), id },
    ]);
    expect(v1.pools[0]!.review).toBe("2026-09-01");
    expect(isOverdue(v1.pools[0]!.review ?? null, TODAY)).toBe(true);
  });

  it("refuses a review date that is not a date, or an unknown pool", () => {
    const v = replay(SEED, []);
    expect(refusal(v, { kind: "review", poolId: "seed-10",
      due: "soon" })).toBe("due");
    expect(refusal(v, { kind: "review", poolId: "nope",
      due: "2026-11-01" })).toBe("no-pool");
    expect(refusal(v, { kind: "review", poolId: "seed-10",
      due: "2026-11-01" })).toBeNull();
  });
});
