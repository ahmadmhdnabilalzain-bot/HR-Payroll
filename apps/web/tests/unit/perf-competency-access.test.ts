import { describe, expect, it } from "vitest";
import { canSeeGaps } from "../../src/perf/competency/access";

const managerOf = (id: string): string | null =>
  id === "emp-010" ? "emp-001" : null;

describe("who may see competency gaps", () => {
  it("HR and the General manager see every gap", () => {
    expect(canSeeGaps({ id: "emp-900", role: "hr" }, "emp-010",
      managerOf)).toBe(true);
    expect(canSeeGaps({ id: "emp-901", role: "gm" }, "emp-010",
      managerOf)).toBe(true);
  });

  it("the person sees their own gaps; their line manager sees theirs",
    () => {
      expect(canSeeGaps({ id: "emp-010", role: "employee" }, "emp-010",
        managerOf)).toBe(true);
      expect(canSeeGaps({ id: "emp-001", role: "manager" }, "emp-010",
        managerOf)).toBe(true);
    });

  it("IT, other employees and other managers never see them", () => {
    expect(canSeeGaps({ id: "emp-902", role: "it" }, "emp-010",
      managerOf)).toBe(false);
    expect(canSeeGaps({ id: "emp-011", role: "employee" }, "emp-010",
      managerOf)).toBe(false);
    expect(canSeeGaps({ id: "emp-020", role: "manager" }, "emp-010",
      managerOf)).toBe(false);
  });
});
