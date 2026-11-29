/**
 * Words and fuzzy matching for the palette's actions. No model: a
 * query is lower-cased words, a name matches a word when it starts with
 * it or is one typing slip away from it. Pure, so tests read it as is.
 */

/** Lower-case words of a phrase, "Ahmed's" read as "ahmed". */
export function words(text: string): string[] {
  return text.toLowerCase().replace(/[’']s\b/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/[\s-]+/).filter(Boolean);
}

/** Edits (insert, delete, replace, swap) between two short words. */
export function distance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j += 1) d[0]![j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1,
        d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
    }
  }
  return d[a.length]![b.length]!;
}

type Fit = 0 | 1 | 2 | 3;

/**
 * How well a typed word fits a known word: 3 the same, 2 a start of it
 * (three letters at least), 1 a slip or two away (longer words only),
 * 0 no fit.
 */
export function fit(typed: string, known: string): Fit {
  if (typed === known) return 3;
  if (typed.length >= 3 && known.startsWith(typed)) return 2;
  const slack = known.length >= 7 ? 2 : known.length >= 4 ? 1 : 0;
  return slack > 0 && typed.length >= 4 &&
    distance(typed, known) <= slack ? 1 : 0;
}

/** The best fit of a typed word against any of the known words. */
export const bestFit = (typed: string, known: readonly string[]): Fit =>
  known.reduce<Fit>((m, k) => {
    const f = fit(typed, k);
    return f > m ? f : m;
  }, 0);

export interface Query {
  /** The words as typed, in order. */
  readonly words: readonly string[];
  /** True when any typed word is (or nearly is) one of these. */
  has(...known: string[]): boolean;
  /** The words that none of the given words claims. */
  rest(...claimed: string[]): string[];
}

/** A parsed query: the words and two questions asked of them. */
export function parse(text: string): Query {
  const w = words(text);
  return {
    words: w,
    has: (...known) => w.some((x) => bestFit(x, known) >= 1),
    rest: (...claimed) => w.filter((x) => bestFit(x, claimed) === 0),
  };
}

export interface Named { id: string; names: readonly string[] }

export interface Found<T extends Named> { item: T; score: number }

/**
 * The people (or anything with names) every left-over word points at.
 * Each word must fit some part of a name; the best total wins. Ties at
 * the top are all returned, so "ahmed" with two Ahmeds lists both and
 * nothing is guessed.
 */
export function findNamed<T extends Named>(left: readonly string[],
  items: readonly T[]): Found<T>[] {
  if (left.length === 0) return [];
  const scored = items.flatMap((item): Found<T>[] => {
    const parts = item.names.flatMap(words);
    const each = left.map((x) => bestFit(x, parts));
    return each.every((f) => f > 0)
      ? [{ item, score: each.reduce<number>((a, f) => a + f, 0) }] : [];
  });
  const top = Math.max(0, ...scored.map((x) => x.score));
  return scored.filter((x) => x.score === top).slice(0, 4);
}
