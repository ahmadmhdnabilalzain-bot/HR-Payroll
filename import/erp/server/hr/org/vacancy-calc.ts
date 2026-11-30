/** Headcount arithmetic of a position: approved seats, people in them and seats already spoken for. */

export type SeatFigures = {
  approved: number;
  filled: number;
  /** Seats promised to open requisitions, vacancies and offers that are not yet people in the seat. */
  committed: number;
};

/**
 * Seats are counted in FTE (HR3-8): a seat is the position's own FTE, so a half-time person in a full-time seat fills half
 * a seat and another half-timer still fits. `filled` and `committed` are therefore fractions of a seat.
 */
const round2 = (value: number) => Math.round(value * 100) / 100;

/** People in a position as seats: their FTE added up, over the FTE of one seat of the position. */
export function filledSeats(filledFte: number, seatFte: number): number {
  return seatFte > 0 ? round2(filledFte / seatFte) : 0;
}

/** HR4-4: what a requisition or offer for `people` hires of `fte` each takes, in seats of `seatFte`. */
export function requestSeats(people: number, fte: number, seatFte: number): number {
  return seatFte > 0 ? round2((people * fte) / seatFte) : people;
}

/** Why an FTE cannot be used on a requisition or offer, or null (above 0, at most 1, as on positions and employees). */
export function fteProblem(fte: number): string | null {
  if (!Number.isFinite(fte) || fte <= 0) return "The FTE must be above 0 (0.5 for half time, 1 for full time).";
  if (fte > 1) return "The FTE is at most 1 (full time).";
  return null;
}

/** Seats free to recruit against: approved less filled less committed (never below zero). */
export function freeSeats(figures: SeatFigures): number {
  return Math.max(0, round2(figures.approved - figures.filled - figures.committed));
}

/** Seats vacant today, whether or not someone is already recruiting for them. */
export function vacantSeats(figures: Pick<SeatFigures, "approved" | "filled">): number {
  return Math.max(0, figures.approved - figures.filled);
}

/**
 * Seat control by FTE (gap HF-5): a position holds `approved` seats of `seatFte` each, so two half-time people can share
 * one full-time seat. True when the people already in it (`usedFte`) and the one being added still fit.
 */
export function fitsFte(figures: { approved: number; seatFte: number; usedFte: number }, adding: number): boolean {
  return figures.usedFte + adding <= figures.approved * figures.seatFte + 1e-9;
}

/** Whether a request for `seats` more people fits the position. */
export function fitsPosition(figures: SeatFigures, seats: number): boolean {
  return seats <= freeSeats(figures) + 1e-9;
}

/** The message when it does not: what the position holds and what to do next. */
export function noVacancyMessage(title: string, figures: SeatFigures, seats: number, autoRaised: boolean): string {
  const free = freeSeats(figures);
  const next = autoRaised
    ? "A headcount change request has been raised for HR to approve. Submit again once it is approved."
    : "Ask HR to raise the approved headcount (Organisation, positions) first.";
  const n = (value: number) => String(round2(value));
  return (
    `The position "${title}" has ${figures.approved} approved ${figures.approved === 1 ? "seat" : "seats"}, ` +
    `${n(figures.filled)} filled and ${n(figures.committed)} already being recruited (people count by full-time equivalent), so ${n(free)} ` +
    `${free === 1 ? "is" : "are"} free but ${seats} ${seats === 1 ? "is" : "are"} needed. ${next}`
  );
}
