import type {
  EnpsSummary,
  QuestionResult,
  SurveyQuestion,
  SurveyQuestionKind,
} from "@payroll/contract";
import { meanOneDecimal } from "./distribution";

/** Allowed answer values per question kind, ascending. */
export function allowedValues(kind: SurveyQuestionKind): number[] {
  const [lo, hi] = kind === "enps" ? [0, 10] : kind === "scale-5" ? [1, 5]
    : [0, 1];
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

/** Integer division rounded half away from zero (b > 0). */
function divRound(a: number, b: number): number {
  const q = Math.floor((Math.abs(a) * 2 + b) / (2 * b));
  return a < 0 ? -q : q;
}

/**
 * eNPS (industry convention, not law): 9-10 promoters, 7-8 passives,
 * 0-6 detractors; score = (promoters - detractors) * 100 / n, rounded
 * half away from zero. Pure; null when empty.
 */
export function enpsSummary(values: number[]): EnpsSummary | null {
  if (values.length === 0) return null;
  const promoters = values.filter((v) => v >= 9).length;
  const detractors = values.filter((v) => v <= 6).length;
  const passives = values.length - promoters - detractors;
  return { promoters, passives, detractors,
    score: divRound((promoters - detractors) * 100, values.length) };
}

/** Counts per allowed value; mean for scale-5; eNPS for enps. Pure. */
export function questionResult(q: SurveyQuestion, values: number[])
  : QuestionResult {
  return { questionId: q.id, kind: q.kind, n: values.length,
    counts: allowedValues(q.kind).map((value) => ({ value,
      count: values.filter((v) => v === value).length })),
    mean: q.kind === "scale-5" ? meanOneDecimal(values) : null,
    enps: q.kind === "enps" ? enpsSummary(values) : null };
}
