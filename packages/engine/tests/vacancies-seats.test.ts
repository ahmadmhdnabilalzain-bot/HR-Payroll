import { describe, expect, it } from "vitest";
import {
  filledSeats, fitsFte, fitsPosition, freeSeats, fteProblem, fullSeat,
  noVacancy, requestSeats, vacantSeats, VACANCY_MESSAGES_AR,
  VACANCY_MESSAGES_EN,
} from "../src/vacancies";

describe("seats in hundredths", () => {
  it("reads a full seat from the pack", () => {
    expect(fullSeat("2026-11-30")).toBe(100);
  });
  it("counts people as seats by their FTE", () => {
    expect(filledSeats(150, 100)).toBe(150);
    expect(filledSeats(50, 50)).toBe(100);
    expect(filledSeats(100, 0)).toBe(0);
  });
  it("counts what a request takes", () => {
    expect(requestSeats(2, 50, 100)).toBe(100);
    expect(requestSeats(3, 100, 100)).toBe(300);
    expect(requestSeats(2, 50, 0)).toBe(200);
  });
});

describe("free and vacant seats", () => {
  it("takes filled and committed from approved, never below zero", () => {
    expect(freeSeats({ approved: 3, filled: 100, committed: 50 })).toBe(150);
    expect(freeSeats({ approved: 1, filled: 100, committed: 100 })).toBe(0);
  });
  it("counts vacant seats whether or not recruiting", () => {
    expect(vacantSeats({ approved: 3, filled: 100 })).toBe(200);
    expect(vacantSeats({ approved: 1, filled: 300 })).toBe(0);
  });
});

describe("fit", () => {
  it("lets two half-timers share one full-time seat", () => {
    const f = { approved: 1, seatFteH: 100, usedFteH: 50 };
    expect(fitsFte(f, 50)).toBe(true);
    expect(fitsFte(f, 60)).toBe(false);
  });
  it("fits a request within the free seats", () => {
    const f = { approved: 2, filled: 100, committed: 0 };
    expect(fitsPosition(f, 100)).toBe(true);
    expect(fitsPosition(f, 101)).toBe(false);
  });
});

describe("fte problems", () => {
  it("accepts above 0 up to full time", () => {
    expect(fteProblem(50, 100)).toBeNull();
    expect(fteProblem(100, 100)).toBeNull();
  });
  it("refuses zero, negative, NaN and over full time", () => {
    expect(fteProblem(0, 100)?.code).toBe("FTE_ABOVE_ZERO");
    expect(fteProblem(Number.NaN, 100)?.code).toBe("FTE_ABOVE_ZERO");
    expect(fteProblem(101, 100)?.code).toBe("FTE_AT_MOST_FULL");
  });
});

describe("no vacancy", () => {
  const f = { approved: 1, filled: 100, committed: 0 };
  it("says whether a change request was raised", () => {
    expect(noVacancy("Driver", f, 100, true).code).toBe("NO_VACANCY_RAISED");
    const n = noVacancy("Driver", f, 100, false);
    expect(n.code).toBe("NO_VACANCY_ASK_HR");
    expect(n.params).toMatchObject(
      { title: "Driver", free: "0", needed: "100" });
  });
});

describe("vacancy messages", () => {
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
  it("have the same keys and placeholders in both languages", () => {
    expect(Object.keys(VACANCY_MESSAGES_AR).sort())
      .toEqual(Object.keys(VACANCY_MESSAGES_EN).sort());
    for (const k of Object.keys(VACANCY_MESSAGES_EN)) {
      expect(holes(VACANCY_MESSAGES_AR[k]!))
        .toBe(holes(VACANCY_MESSAGES_EN[k]!));
    }
  });
  it("never use the word approved in Arabic", () => {
    for (const v of Object.values(VACANCY_MESSAGES_AR)) {
      expect(v).not.toContain("معتمد");
    }
  });
});
