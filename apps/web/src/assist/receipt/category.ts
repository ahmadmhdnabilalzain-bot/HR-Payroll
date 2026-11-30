import { fold, hasPhrase, wordsOf } from "../normalise";

/**
 * The documented category rules: a receipt's words point at one of the
 * claim categories the expense form offers. English words match at the
 * start of a word; Arabic words match anywhere in a word (a prefix such
 * as "ل" is attached to it). The category is always a guess, shown as
 * one, and the person can change it. The table is data: the Rules page
 * lists it and a test holds that every kind is one the form offers.
 */
export interface CategoryRule {
  kind: string;
  en: readonly string[];
  ar: readonly string[];
}

export const CATEGORY_RULES: readonly CategoryRule[] = [
  { kind: "Taxi and parking",
    en: ["taxi", "cab", "uber", "careem", "parking", "salik", "toll",
      "ride"],
    ar: ["تاكسي", "اجره", "مواقف", "سالك", "موقف"] },
  { kind: "Client meal",
    en: ["restaurant", "cafe", "coffee", "lunch", "dinner", "breakfast",
      "grill", "kitchen", "meal", "bistro"],
    ar: ["مطعم", "مقهى", "قهوه", "غداء", "عشاء", "وجبه"] },
  { kind: "Travel",
    en: ["airline", "airways", "flight", "hotel", "ticket", "boarding",
      "metro", "train"],
    ar: ["طيران", "فندق", "رحله", "تذكره", "قطار"] },
  { kind: "Office supplies",
    en: ["stationery", "office", "paper", "pens", "ink", "toner",
      "notebook", "printer"],
    ar: ["قرطاسيه", "مكتبيه", "اقلام", "اوراق", "حبر", "دفتر"] },
  { kind: "Books and courses",
    en: ["book", "bookshop", "course", "training", "academy", "tuition",
      "seminar"],
    ar: ["كتاب", "كتب", "دوره", "تدريب", "اكاديميه"] },
];

export interface CategoryHit { kind: string; word: string }

/** The category a receipt's words point at (most words win), or null. */
export function guessCategory(text: string): CategoryHit | null {
  const words = wordsOf(text);
  const folded = fold(text);
  let best: (CategoryHit & { n: number }) | null = null;
  for (const r of CATEGORY_RULES) {
    const hits = [...r.en.filter((w) => hasPhrase(words, w)),
      ...r.ar.filter((w) => folded.includes(fold(w)))];
    const first = hits[0];
    if (first !== undefined && (best === null || hits.length > best.n)) {
      best = { kind: r.kind, word: first, n: hits.length };
    }
  }
  return best === null ? null : { kind: best.kind, word: best.word };
}
