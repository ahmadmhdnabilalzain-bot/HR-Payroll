import { requireParam, selectPack } from "../rules/select";
import { VACANCY_PACKS } from "../rules/vacancies-pack";

/**
 * Headcount arithmetic of a position. Seats are counted in hundredths
 * of a full-time seat (integers): a half-time person in a full-time
 * seat fills 50, so another half-timer still fits.
 */
export type SeatFigures = {
  /** Approved seats, whole seats. */
  approved: number;
  /** Seats filled, hundredths. */
  filled: number;
  /** Seats promised to requisitions and offers, hundredths. */
  committed: number;
};

/** Hundredths in one full-time seat, from the rule pack. */
export function fullSeat(onDate: string): number {
  const pack = selectPack(VACANCY_PACKS, onDate);
  return Number(requireParam(pack, "fullTimeHundredths").value);
}

const div = (n: number, d: number): number => Math.round((n * 100) / d);

/** People in a position as seats: FTE hundredths over the seat's FTE. */
export function filledSeats(filledFteH: number, seatFteH: number): number {
  return seatFteH > 0 ? div(filledFteH, seatFteH) : 0;
}

/** Seats a request for `people` hires of `fteH` each takes. */
export function requestSeats(
  people: number,
  fteH: number,
  seatFteH: number,
): number {
  return seatFteH > 0 ? div(people * fteH, seatFteH) : people * 100;
}

/** Why an FTE (hundredths) cannot be used, or null. */
export function fteProblem(fteH: number, full: number):
  { code: string; params: Record<string, string> } | null {
  if (!Number.isFinite(fteH) || fteH <= 0) {
    return { code: "FTE_ABOVE_ZERO", params: {} };
  }
  if (fteH > full) return { code: "FTE_AT_MOST_FULL", params: {} };
  return null;
}

/** Seats free to recruit against (hundredths, never below zero). */
export function freeSeats(f: SeatFigures): number {
  return Math.max(0, f.approved * 100 - f.filled - f.committed);
}

/** Seats vacant today (hundredths), recruiting or not. */
export function vacantSeats(f: Pick<SeatFigures, "approved" | "filled">):
  number {
  return Math.max(0, f.approved * 100 - f.filled);
}

/** True when the people in the seat plus the one added still fit. */
export function fitsFte(
  f: { approved: number; seatFteH: number; usedFteH: number },
  addingH: number,
): boolean {
  return f.usedFteH + addingH <= f.approved * f.seatFteH;
}

/** Whether a request for `seatsH` (hundredths) fits the position. */
export function fitsPosition(f: SeatFigures, seatsH: number): boolean {
  return seatsH <= freeSeats(f);
}

export type NoVacancy = { code: string; params: Record<string, string> };

/** The reason it does not fit, as a code with params. */
export function noVacancy(
  title: string,
  f: SeatFigures,
  seatsH: number,
  autoRaised: boolean,
): NoVacancy {
  return {
    code: autoRaised ? "NO_VACANCY_RAISED" : "NO_VACANCY_ASK_HR",
    params: {
      title,
      approved: String(f.approved),
      filled: String(f.filled),
      committed: String(f.committed),
      free: String(freeSeats(f)),
      needed: String(seatsH),
    },
  };
}
