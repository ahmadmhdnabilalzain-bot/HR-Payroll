/**
 * FICTIONAL mid-year ratings for the bonus pool drafts. The demo data
 * files this module may not import hold no rating accessor, so the
 * pool drafts carry their own seed: a rating of 1 to 5 for each person
 * on the staff list, and none for some, so the "no rating" case shows.
 * Not the appraisal system, and never a figure a person is paid on.
 */
export function ratingOf(employeeId: string): number | null {
  const n = Number(/(\d+)$/.exec(employeeId)?.[1] ?? "0");
  if (n === 0 || n % 11 === 0) return null;
  return ((n * 7) % 5) + 1;
}
