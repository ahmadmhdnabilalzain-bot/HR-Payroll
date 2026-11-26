import type { PeerSummary, ReviewView } from "@payroll/contract";

/** Counts per scale value, in scale order. Pure. */
function counts(values: number[], ratings: (number | null)[]) {
  return values.map((value) => ({ value,
    count: ratings.filter((r) => r === value).length }));
}

/**
 * The peer (360) summary. Only submitted reviews count; nothing but
 * the counts is shown below `minCount`. Comments are sorted by text,
 * so their order says nothing about who wrote them. `reviews` (with
 * authors) only when `withAuthors` (owner and hr).
 */
export function summarisePeers(reviews: ReviewView[], minCount: number,
  withAuthors: boolean, scaleValues: number[] = [], nominated = 0,
  questionIds: string[] = []): PeerSummary {
  const done = reviews.filter((r) => r.status === "submitted");
  const shown = done.length >= minCount;
  const ids = questionIds.length > 0 ? questionIds
    : [...new Set(done.flatMap((r) => r.answers.map((a) => a.questionId)))]
      .sort();
  const questions = !shown ? [] : ids.map((questionId) => {
    const answers = done.flatMap((r) => r.answers
      .filter((a) => a.questionId === questionId));
    return { questionId,
      ratingCounts: counts(scaleValues, answers.map((a) => a.rating)),
      comments: answers.map((a) => a.comment)
        .filter((c): c is string => c !== null && c.trim() !== "").sort() };
  });
  return { nominated: Math.max(nominated, reviews.length),
    submitted: done.length, shown, minCount, questions,
    overallCounts: shown ? counts(scaleValues,
      done.map((r) => r.overallRating)) : [],
    reviews: withAuthors ? reviews : null };
}
