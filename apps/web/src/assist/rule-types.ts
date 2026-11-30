import type { Role } from "../demo/state";

/** English and Arabic of one text. */
export type Pair = readonly [en: string, ar: string];
export type Both = { readonly en: readonly string[];
  readonly ar: readonly string[] };

/**
 * One documented rule of the Assistant. The table is data: the matcher
 * (match.ts), the Rules page and the tests all read it, so a rule that
 * is not here cannot answer, and a rule here is shown to everyone.
 */
export interface Rule {
  /** Stable id, shown on every answer ("own.leave-balance"). */
  id: string;
  scope: "own" | "team" | "company" | "finder";
  /** The rule in one plain sentence. */
  text: Pair;
  /** The records it reads, in words. */
  reads: Pair;
  /** Roles that may ask it. */
  who: readonly Role[];
  /** True when the answer holds pay: never offered to the IT manager. */
  pay?: true;
  /** Questions that must resolve to this rule (the tests run them). */
  examples: Both;
  /** Word-start phrases that point at the rule; the longest wins. */
  phrases: Both;
  /** Words that name the scope ("team", "company"): a small bonus. */
  cue?: Both;
}

export const ROLE_WORD: Record<Role, Pair> = {
  employee: ["employees", "الموظفون"],
  manager: ["managers", "المديرون"],
  hr: ["HR", "الموارد البشرية"],
  gm: ["the General manager", "المدير العام"],
  it: ["the IT manager", "مدير تقنية المعلومات"],
};
