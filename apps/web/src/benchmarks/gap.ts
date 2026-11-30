import type { WfPerson } from "../demo/data/intel-workforce-types";
import { equityRows, type EquityRow } from "../intel/workforce/equity";
import { bandFor } from "./compa";
import type { Band } from "./model";

/**
 * The pay-gap check by group. It reuses the existing pay-equity
 * analysis (intel/workforce/equity.ts) unchanged: the same groups, the
 * same least-squares fit, the same rule that a group under five people
 * is hidden. The only difference is the yardstick: each person's basic
 * pay is set against the middle of the client's own survey band instead
 * of the company grade ladder. People with no matching band are left
 * out, never guessed.
 */

export interface GapPair {
  id: string;
  /** Against the company grade ladder (the existing analysis). */
  ladder: EquityRow;
  /** Against the client's survey bands. */
  survey: EquityRow;
}

export interface GapResult {
  pairs: GapPair[];
  /** People with a band, and all people, for the explain drawer. */
  matched: number;
  total: number;
}

/** The people with the band's middle and minimum put in. */
export function surveyPeople(people: readonly WfPerson[],
  bands: readonly Band[]): WfPerson[] {
  return people.flatMap((p) => {
    const b = bandFor(p, bands);
    return b === null ? [] : [{ ...p, bandMid: b.mid, bandFloor: b.min }];
  });
}

export function gapPairs(people: readonly WfPerson[],
  bands: readonly Band[], asOf: string): GapResult {
  const mine = surveyPeople(people, bands);
  const survey = equityRows(mine, asOf);
  const pairs = equityRows(people, asOf).map((ladder, i) =>
    ({ id: ladder.id, ladder, survey: survey[i]! }));
  return { pairs, matched: mine.length, total: people.length };
}
