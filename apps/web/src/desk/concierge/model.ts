import type { Viewer } from "../ctx";

import { IDEA } from "./id";

export { IDEA };

/** Everyone who is signed in with a working seat may ask. */
export const mayOpen = (v: Viewer): boolean => !v.readOnly;

/** A place the concierge can send someone to. */
export interface Place {
  id: string;
  label: string;
  /** Extra words that point at it (the area's own keywords). */
  words: string;
  href: string;
  /** The part of the app it sits in, in plain words. */
  where: string;
}

export interface Hit {
  place: Place;
  /** The words of the question that matched, for the person to see. */
  matched: string[];
}

const STOP = new Set(["the", "a", "an", "i", "me", "my", "to", "of", "for",
  "and", "or", "in", "on", "at", "is", "are", "do", "does", "how", "can",
  "what", "where", "when", "who", "want", "need", "would", "like", "please",
  "show", "find", "open", "go", "get", "it", "this", "that", "with", "be",
  "have", "has", "so", "up", "about"]);

/** Lower-case words, short filler left out, a plural folded to its
 * singular so "payslips" finds "payslip". */
export function wordsOf(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return raw.filter((w) => !STOP.has(w) && w.length > 1).map((w) =>
    w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1)
      : w);
}

/** Does the question word point at this word of a place? */
const near = (q: string, w: string): boolean => q === w ||
  (q.length >= 4 && (w.startsWith(q) || q.startsWith(w) && w.length >= 4));

/**
 * The places that fit a question, best first. It matches words to the
 * names and keywords of the places this seat can open, and answers
 * nothing itself: it only routes. No match gives an empty list, and the
 * page then says so.
 */
export function ask(question: string, places: readonly Place[],
  limit = 5): Hit[] {
  const q = [...new Set(wordsOf(question))];
  if (q.length === 0) return [];
  const hits: (Hit & { score: number })[] = [];
  for (const place of places) {
    const head = wordsOf(place.label);
    const tail = wordsOf(place.words);
    const matched: string[] = [];
    let score = 0;
    for (const w of q) {
      if (head.some((x) => near(w, x))) {
        score += 3;
        matched.push(w);
      } else if (tail.some((x) => near(w, x))) {
        score += 1;
        matched.push(w);
      }
    }
    if (score > 0) hits.push({ place, matched, score });
  }
  return hits.sort((a, b) => b.score - a.score ||
    a.place.label.localeCompare(b.place.label)).slice(0, limit)
    .map(({ place, matched }) => ({ place, matched }));
}
