import { mulDiv, type Fils } from "@payroll/engine";
import type { WfPerson } from "../demo/data/intel-workforce-types";
import { isAnyFamily, type Band } from "./model";

/**
 * Compa-ratio and position in band (pure, integer fils only). Both
 * are worked out straight from the amounts and rounded once, half up,
 * so no figure is rounded twice:
 *   compa-ratio     = basic pay / band midpoint, in hundredths (1.03)
 *   position in band = (basic - min) / (max - min), in tenths of a
 *                      percent; below the minimum it is negative and
 *                      above the maximum it is over 100 per cent.
 */

export type Where = "below" | "within" | "above";

export interface Place {
  band: Band;
  /** Hundredths: 103 reads 1.03. */
  compa: number;
  /** Tenths of a percent: 505 reads 50.5%. */
  position: number;
  where: Where;
}

export const compaHundredths = (salary: Fils, mid: Fils): number =>
  Number(mulDiv(salary, 100n, mid, "HALF_UP"));

export const positionTenths = (salary: Fils, min: Fils, max: Fils): number =>
  Number(mulDiv((salary - min) as Fils, 1000n, (max - min), "HALF_UP"));

export const whereIn = (salary: Fils, min: Fils, max: Fils): Where =>
  salary < min ? "below" : salary > max ? "above" : "within";

const norm = (s: string): string => s.trim().toLowerCase();

/** How well a band fits a person; 0 means it does not. */
function fit(p: Pick<WfPerson, "gradeCode" | "grade" | "departmentText" |
  "jobTitle" | "jobKey">, b: Band): number {
  const grade = norm(b.grade) === norm(p.gradeCode) ? 2
    : norm(b.grade) === String(p.grade) ? 1 : 0;
  const names = [p.departmentText, p.jobTitle, p.jobKey].map(norm);
  const family = isAnyFamily(b.family) ? 1
    : names.includes(norm(b.family)) ? 2 : 0;
  return grade === 0 || family === 0 ? 0 : grade * 10 + family;
}

/**
 * The band for a person: the most specific grade wins (5C over 5),
 * then the most specific family (a department or job title over All).
 * A person with no matching band gets none: nothing is guessed.
 */
export function bandFor(p: Parameters<typeof fit>[0],
  bands: readonly Band[]): Band | null {
  let best: Band | null = null;
  let top = 0;
  for (const b of bands) {
    const f = fit(p, b);
    if (f > top) {
      top = f;
      best = b;
    }
  }
  return best;
}

export function placeOf(p: WfPerson, bands: readonly Band[]): Place | null {
  const band = bandFor(p, bands);
  if (band === null) return null;
  const s = p.basicMonthly;
  return { band, compa: compaHundredths(s, band.mid),
    position: positionTenths(s, band.min, band.max),
    where: whereIn(s, band.min, band.max) };
}

/** "1.03" from hundredths. */
export const ratioText = (h: number): string =>
  `${Math.floor(h / 100)}.${String(h % 100).padStart(2, "0")}`;

/** "50.5%" from tenths of a percent (a minus is U+2212). */
export function pctText(t: number): string {
  const a = Math.abs(t);
  return `${t < 0 ? "−" : ""}${Math.floor(a / 10)}.${a % 10}%`;
}
