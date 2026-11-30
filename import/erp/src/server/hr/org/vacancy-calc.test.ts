import { describe, expect, it } from "vitest";
import { fteProblem, filledSeats, fitsFte, fitsPosition, freeSeats, noVacancyMessage, requestSeats, vacantSeats } from "./vacancy-calc";

describe("seat figures", () => {
  const figures = { approved: 5, filled: 3, committed: 1 };
  it("counts free and vacant seats", () => {
    expect(freeSeats(figures)).toBe(1);
    expect(vacantSeats(figures)).toBe(2);
  });
  it("never goes below zero when a position is over-filled", () => {
    expect(freeSeats({ approved: 2, filled: 4, committed: 0 })).toBe(0);
    expect(vacantSeats({ approved: 2, filled: 4 })).toBe(0);
  });
  it("fits a request only when enough seats are free", () => {
    expect(fitsPosition(figures, 1)).toBe(true);
    expect(fitsPosition(figures, 2)).toBe(false);
  });
  it("explains what to do next", () => {
    expect(noVacancyMessage("Scaffolder", figures, 2, false)).toMatch(/Ask HR to raise the approved headcount/);
    expect(noVacancyMessage("Scaffolder", figures, 2, true)).toMatch(/headcount change request has been raised/);
    expect(noVacancyMessage("Scaffolder", figures, 2, false)).toMatch(/5 approved seats, 3 filled and 1 already/);
  });
});

describe("seat control by FTE (HF-5)", () => {
  it("lets two half-time people share one full-time seat, and refuses a third", () => {
    const seat = { approved: 1, seatFte: 1 };
    expect(fitsFte({ ...seat, usedFte: 0 }, 0.5)).toBe(true);
    expect(fitsFte({ ...seat, usedFte: 0.5 }, 0.5)).toBe(true);
    expect(fitsFte({ ...seat, usedFte: 1 }, 0.5)).toBe(false);
  });

  it("behaves as head count when everyone is full time", () => {
    expect(fitsFte({ approved: 2, seatFte: 1, usedFte: 1 }, 1)).toBe(true);
    expect(fitsFte({ approved: 2, seatFte: 1, usedFte: 2 }, 1)).toBe(false);
  });
});

describe("requisition and offer seat checks by FTE (HR3-8)", () => {
  it("counts people as fractions of a seat", () => {
    expect(filledSeats(0.5, 1)).toBe(0.5);
    expect(filledSeats(1.5, 0.5)).toBe(3);
    expect(filledSeats(2, 0)).toBe(0);
  });
  it("leaves half a seat free when one half-time person sits in a full-time seat", () => {
    const figures = { approved: 1, filled: filledSeats(0.5, 1), committed: 0 };
    expect(freeSeats(figures)).toBe(0.5);
    expect(fitsPosition(figures, 1)).toBe(false);
    expect(fitsPosition(figures, 0.5)).toBe(true);
  });
  it("is not caught out by fractions that do not add exactly", () => {
    expect(freeSeats({ approved: 1, filled: 0.1 + 0.2, committed: 0 })).toBe(0.7);
    expect(fitsPosition({ approved: 1, filled: 0.1 + 0.2, committed: 0 }, 0.7)).toBe(true);
  });
});

describe("HR4-4 requisitions and offers carry their own FTE", () => {
  it("counts a request as people x FTE over the FTE of one seat", () => {
    expect(requestSeats(2, 0.5, 1)).toBe(1);
    expect(requestSeats(3, 1, 1)).toBe(3);
    expect(requestSeats(1, 0.5, 0.5)).toBe(1);
    expect(requestSeats(1, 0.25, 0.5)).toBe(0.5);
  });
  it("lets two half-time hires share the one free full-time seat, and refuses a third", () => {
    const figures = { approved: 2, filled: 1, committed: 0 };
    expect(fitsPosition(figures, requestSeats(2, 0.5, 1))).toBe(true);
    expect(fitsPosition(figures, requestSeats(3, 0.5, 1))).toBe(false);
  });
  it("takes an FTE above zero and at most one", () => {
    expect(fteProblem(0.5)).toBeNull();
    expect(fteProblem(1)).toBeNull();
    expect(fteProblem(0)).toMatch(/above 0/);
    expect(fteProblem(1.5)).toMatch(/at most 1/);
  });
});
