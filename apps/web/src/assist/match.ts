import type { Role } from "../demo/state";
import { countWords, hasPhrase, tokensOf, wordsOf } from "./normalise";
import { RULES, type Rule } from "./rules";

/**
 * Words to a rule, with no model: every phrase of a rule that starts a
 * word of the question scores three per word of the phrase (the longest
 * wins), and a scope cue ("team", "company") adds two. A tie goes to a
 * rule the role may ask, then to the earlier rule in the table. The
 * score and the rule are all there is to explain. Pure.
 */
export interface Scored { rule: Rule; score: number }

const CUE_BONUS = 2;

export const mayAsk = (r: Rule, role: Role): boolean =>
  r.who.includes(role) && !(r.pay === true && role === "it");

export function scoreRule(words: string, r: Rule): number {
  let best = 0;
  for (const p of [...r.phrases.en, ...r.phrases.ar]) {
    if (hasPhrase(words, p)) best = Math.max(best, 3 * countWords(p));
  }
  if (best === 0) return 0;
  const cues = r.cue === undefined ? [] : [...r.cue.en, ...r.cue.ar];
  return best + (cues.some((c) => hasPhrase(words, c)) ? CUE_BONUS : 0);
}

/** The best rule for the words, whoever may ask it; null when none. */
export function bestRule(question: string, role: Role): Scored | null {
  const words = wordsOf(question);
  let top: Scored | null = null;
  for (const rule of RULES) {
    const score = scoreRule(words, rule);
    if (score === 0) continue;
    const better = top === null || score > top.score ||
      (score === top.score && mayAsk(rule, role) && !mayAsk(top.rule, role));
    if (better) top = { rule, score };
  }
  return top;
}

/** Up to `n` rules this role may ask, nearest to the words first. */
export function nearestRules(question: string, role: Role, n = 3): Rule[] {
  const q = new Set(tokensOf(question));
  const allowed = RULES.filter((r) => mayAsk(r, role));
  const overlap = (r: Rule): number => {
    const t = tokensOf([...r.phrases.en, ...r.phrases.ar,
      ...r.examples.en, ...r.examples.ar].join(" "));
    return new Set(t.filter((w) => q.has(w))).size;
  };
  const ranked = allowed.map((r) => ({ r, n: overlap(r) }))
    .sort((a, b) => b.n - a.n);
  const near = ranked.filter((x) => x.n > 0);
  return (near.length > 0 ? near : ranked).slice(0, n).map((x) => x.r);
}

/** The questions to offer as chips: one example per rule the role may ask. */
export function suggestions(role: Role, lang: "en" | "ar"): string[] {
  return RULES.filter((r) => mayAsk(r, role)).map((r) =>
    r.examples[lang][0] ?? "");
}
