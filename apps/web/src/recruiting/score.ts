import type { RecCompetency, RecScorecard } from
  "../demo/data/recruiting-types";

/**
 * The weighted score of a candidate's scorecards, and its basis. It is
 * arithmetic on ratings people entered (1 to 5), with the role's weights
 * shown. It never moves a candidate, never rejects and never ranks by
 * itself: a person decides. A missing scorecard is missing, not a zero.
 */

export interface CompScore {
  id: string;
  label: string;
  weight: number;
  /** Mean rating across cards that rated it, or null. */
  mean: number | null;
  rated: number;
}

export interface ScoreBasis {
  /** 0 to 5, two decimals, or null when no scorecard is in. */
  score: number | null;
  cards: number;
  expected: number;
  perComp: CompScore[];
  text: string;
}

const round2 = (x: number): number => Math.round(x * 100) / 100;

/** One card's weighted mean over the competencies it rated. */
export function cardScore(comps: readonly RecCompetency[],
  ratings: Record<string, number>): number | null {
  let w = 0;
  let sum = 0;
  for (const c of comps) {
    const r = ratings[c.id];
    if (r === undefined) continue;
    w += c.weight;
    sum += c.weight * r;
  }
  return w === 0 ? null : round2(sum / w);
}

export function scoreOf(comps: readonly RecCompetency[],
  cards: readonly Pick<RecScorecard, "ratings">[], expected: number,
  missingNames: readonly string[] = []): ScoreBasis {
  const each = cards.map((c) => cardScore(comps, c.ratings))
    .filter((x): x is number => x !== null);
  const score = each.length === 0 ? null
    : round2(each.reduce((n, x) => n + x, 0) / each.length);
  const perComp = comps.map((c): CompScore => {
    const rs = cards.map((k) => k.ratings[c.id])
      .filter((x): x is number => x !== undefined);
    return { id: c.id, label: c.label, weight: c.weight,
      mean: rs.length === 0 ? null
        : round2(rs.reduce((n, x) => n + x, 0) / rs.length),
      rated: rs.length };
  });
  const weights = comps.map((c) => `${c.label} ${c.weight}%`).join(", ");
  const gap = missingNames.length === 0 ? ""
    : ` Still missing: ${missingNames.join(", ")}.`;
  const text = score === null
    ? `No scorecard is in yet (${expected} expected).${gap}`
    : `Average of ${cards.length} of ${expected} scorecard` +
      `${expected === 1 ? "" : "s"}, each a weighted mean of ratings from ` +
      `1 to 5. Weights: ${weights}.${gap} It is arithmetic on ratings ` +
      "people entered. It decides nothing.";
  return { score, cards: cards.length, expected, perComp, text };
}

/** "4.1 of 5", or "No score yet". */
export const scoreText = (s: ScoreBasis): string => s.score === null
  ? "No score yet" : `${s.score.toFixed(1)} of 5`;

/** The weights must add up to 100 (a check for HR's edits). */
export const weightsOk = (comps: readonly Pick<RecCompetency, "weight">[])
  : boolean => comps.reduce((n, c) => n + c.weight, 0) === 100;
