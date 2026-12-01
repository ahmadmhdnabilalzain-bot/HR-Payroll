import { describe, expect, it } from "vitest";
import type { HomeJob } from "../views";
import {
  badgeText, EVERYDAY_JOBS, hasJob, initialsOf, splitJobs,
} from "./home-tiles";

const job = (id: HomeJob["id"], badge: number | null = null): HomeJob =>
  ({ id, badge });

describe("splitJobs", () => {
  it("puts the everyday jobs in grid order and the rest in More", () => {
    const { grid, more } = splitJobs([
      job("team"), job("papers", 2), job("messages", 4),
      job("sign"), job("today"), job("expiries"), job("leave", 1),
    ]);
    expect(grid.map((j) => j.id)).toEqual(["today", "leave", "sign", "papers"]);
    expect(more.map((j) => j.id)).toEqual(["team", "messages", "expiries"]);
    expect(grid[3]?.badge).toBe(2);
  });

  it("keeps the grid order even when the API order differs", () => {
    const reversed = [...EVERYDAY_JOBS].reverse().map((id) => job(id));
    const { grid, more } = splitJobs(reversed);
    expect(grid.map((j) => j.id)).toEqual(EVERYDAY_JOBS);
    expect(more).toEqual([]);
  });

  it("returns empty lists for no jobs", () => {
    expect(splitJobs([])).toEqual({ grid: [], more: [] });
  });
});

describe("hasJob", () => {
  it("finds a job by id", () => {
    expect(hasJob([job("today")], "today")).toBe(true);
    expect(hasJob([job("leave")], "today")).toBe(false);
  });
});

describe("badgeText", () => {
  it("hides zero and caps at 99+", () => {
    expect(badgeText(null)).toBeNull();
    expect(badgeText(0)).toBeNull();
    expect(badgeText(7)).toBe("7");
    expect(badgeText(120)).toBe("99+");
  });
});

describe("initialsOf", () => {
  it("takes the first letter of the first two words", () => {
    expect(initialsOf("Sara Ahmed Ali")).toBe("SA");
    expect(initialsOf("  omar   khalid ")).toBe("OK");
  });

  it("works with one word and with Arabic names", () => {
    expect(initialsOf("Nour")).toBe("N");
    expect(initialsOf("سارة أحمد")).toBe("سأ");
  });

  it("is empty for an empty name", () => {
    expect(initialsOf("   ")).toBe("");
  });
});
