/**
 * Interviews and skill assessments (LEDGER 24bh, task 22): the pure
 * rules. No video is held here: a slot carries the link of the meeting
 * tool the client already uses. A scorecard is rated 1 to 5 per
 * criterion by each interviewer once. A question set is scored by the
 * points earned over the points on offer. Nothing here ranks or
 * decides on a person; the numbers are working shown to people.
 */
export interface Slot {
  id: string;
  candidateId: string;
  interviewId?: string;
  /** ISO date and time, "2026-11-02T10:30" (the client's own clock). */
  startsAt: string;
  /** https link of the client's own meeting tool, or "". */
  link: string;
  panelIds: string[];
}

export interface Criterion { id: string; en: string; ar: string }

export const CRITERIA: readonly Criterion[] = [
  { id: "skills", en: "Role skills", ar: "مهارات الدور" },
  { id: "comm", en: "Communication", ar: "التواصل" },
  { id: "judgement", en: "Judgement", ar: "التقدير" },
  { id: "fit", en: "Team fit", ar: "الانسجام مع الفريق" },
];

export const RATINGS = [1, 2, 3, 4, 5] as const;

export interface Card {
  id: string;
  slotId: string;
  interviewerId: string;
  ratings: Record<string, number>;
  notes: Record<string, string>;
  on: string;
}

export interface Option { id: string; text: string }

export interface Question {
  id: string;
  text: string;
  options: Option[];
  /** Option ids that are correct (one, or several when `multiple`). */
  correct: string[];
  points: number;
  multiple: boolean;
}

export interface QSet { id: string; title: string; questions: Question[] }

export interface Assign {
  id: string;
  setId: string;
  candidateId: string;
  /** Question id to the option ids HR entered; null until entered. */
  answers: Record<string, string[]> | null;
  answeredOn: string | null;
}

export const DEFAULT_PASS_MARK = 60;

/** https only, a host, no spaces and no credentials in the link. */
export function validLink(text: string): string | null {
  const t = text.trim();
  if (t === "" || /\s/.test(t)) return null;
  try {
    const u = new URL(t);
    if (u.protocol !== "https:" || u.hostname === "" ||
      u.username !== "" || u.password !== "") return null;
    return u.hostname.includes(".") ? t : null;
  } catch {
    return null;
  }
}

export const hostOf = (link: string): string => {
  try { return new URL(link).hostname; } catch { return ""; }
};

const mean = (xs: readonly number[]): number =>
  xs.reduce((a, b) => a + b, 0) / xs.length;

export const round1 = (n: number): number => Math.round(n * 10) / 10;

/** A card is complete when every criterion has a whole rating 1 to 5. */
export function cardProblem(ratings: Record<string, number>)
  : "missing" | "range" | null {
  for (const c of CRITERIA) {
    const r = ratings[c.id];
    if (r === undefined) return "missing";
    if (!Number.isInteger(r) || r < 1 || r > 5) return "range";
  }
  return null;
}

export const cardMean = (c: Pick<Card, "ratings">): number =>
  mean(CRITERIA.map((k) => c.ratings[k.id] ?? 0));

export interface CardSummary {
  count: number;
  /** Mean of each interviewer's own mean; null with no card. */
  average: number | null;
  /** Highest minus lowest interviewer mean; null under two cards. */
  spread: number | null;
  perCriterion: { id: string; average: number }[];
  lines: { interviewerId: string; mean: number }[];
}

export function summarise(cards: readonly Card[]): CardSummary {
  const lines = cards.map((c) => ({ interviewerId: c.interviewerId,
    mean: cardMean(c) }));
  const means = lines.map((l) => l.mean);
  return {
    count: cards.length,
    average: cards.length === 0 ? null : round1(mean(means)),
    spread: cards.length < 2 ? null
      : round1(Math.max(...means) - Math.min(...means)),
    perCriterion: cards.length === 0 ? [] : CRITERIA.map((k) => ({
      id: k.id, average: round1(mean(cards.map((c) =>
        c.ratings[k.id] ?? 0))) })),
    lines };
}

/** A question is all or nothing: the chosen options must be exactly
 * the correct ones. */
export function earned(q: Question, chosen: readonly string[]): number {
  const a = [...new Set(chosen)].sort();
  const k = [...q.correct].sort();
  return a.length === k.length && a.every((x, i) => x === k[i])
    ? q.points : 0;
}

export interface Score {
  earned: number;
  total: number;
  /** Whole percent, nearest. */
  percent: number;
  pass: boolean;
  rows: { id: string; text: string; points: number; earned: number }[];
}

export function scoreOf(set: QSet, answers: Record<string, string[]>,
  passMark: number): Score {
  const rows = set.questions.map((q) => ({ id: q.id, text: q.text,
    points: q.points, earned: earned(q, answers[q.id] ?? []) }));
  const got = rows.reduce((a, r) => a + r.earned, 0);
  const total = rows.reduce((a, r) => a + r.points, 0);
  return { earned: got, total,
    percent: total === 0 ? 0 : Math.round((got * 100) / total),
    pass: total > 0 && got * 100 >= passMark * total, rows };
}

/** Why a question set cannot be saved, or null. */
export function setProblem(title: string, qs: readonly Question[])
  : "title" | "none" | "options" | "correct" | "points" | null {
  if (title.trim() === "") return "title";
  if (qs.length === 0) return "none";
  for (const q of qs) {
    if (q.text.trim() === "" || q.options.length < 2 ||
      q.options.some((o) => o.text.trim() === "")) return "options";
    if (q.correct.length === 0 ||
      q.correct.some((c) => !q.options.some((o) => o.id === c)) ||
      (!q.multiple && q.correct.length !== 1)) return "correct";
    if (!Number.isInteger(q.points) || q.points < 1 || q.points > 100) {
      return "points";
    }
  }
  return null;
}
