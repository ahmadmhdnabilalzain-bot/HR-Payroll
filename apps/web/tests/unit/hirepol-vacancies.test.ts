import { describe, expect, it } from "vitest";
import { summarisePlan } from "../../src/hirepol/vacancies";

describe("hiring plan vacancies", () => {
  it("counts filled, vacant and free seats in hundredths", () => {
    const out = summarisePlan([
      { title: "Driver", approvedSeats: 3, peopleFteH: [100, 50],
        committedFteH: 100 },
      { title: "Clerk", approvedSeats: 1, peopleFteH: [100],
        committedFteH: 0 },
    ], "2026-11-30");
    expect(out).toEqual([
      { title: "Driver", filled: 150, vacant: 150, free: 50 },
      { title: "Clerk", filled: 100, vacant: 0, free: 0 },
    ]);
  });
  it("never reports a negative free seat", () => {
    const [r] = summarisePlan([{ title: "Cook", approvedSeats: 1,
      peopleFteH: [100], committedFteH: 200 }], "2026-11-30");
    expect(r!.free).toBe(0);
  });
});
