// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a native
// speaker.
import type { CountedNoun, NounGender } from "./types";

/**
 * The vocabulary of Arabic numerals: number words and the scale nouns.
 * This is the language itself, not a rule or a rate, so it is not in a
 * rule pack. Only the nouns being counted (currencies) and the names
 * of months, titles and nationalities are data in the pack.
 */
export const ZERO = "صفر";
export const AND = "و";

const UNITS_M = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة",
  "سبعة", "ثمانية", "تسعة", "عشرة"];
const UNITS_F = ["", "واحدة", "اثنتان", "ثلاث", "أربع", "خمس", "ست",
  "سبع", "ثماني", "تسع", "عشر"];
const TEENS_M = ["أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر",
  "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const TEENS_F = ["إحدى عشرة", "اثنتا عشرة", "ثلاث عشرة", "أربع عشرة",
  "خمس عشرة", "ست عشرة", "سبع عشرة", "ثماني عشرة", "تسع عشرة"];

export const UNITS: Record<NounGender, readonly string[]> =
  { m: UNITS_M, f: UNITS_F };
export const TEENS: Record<NounGender, readonly string[]> =
  { m: TEENS_M, f: TEENS_F };

export const TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون",
  "ستون", "سبعون", "ثمانون", "تسعون"];
export const HUNDREDS = ["", "مئة", "مئتان", "ثلاثمئة", "أربعمئة",
  "خمسمئة", "ستمئة", "سبعمئة", "ثمانمئة", "تسعمئة"];
export const TWO_HUNDRED_CONSTRUCT = "مئتا";

/** The number one written after its noun: masculine, then feminine. */
export const ONE_AFTER: Record<NounGender, string> =
  { m: "واحد", f: "واحدة" };

/** Thousands and millions are masculine nouns, counted like any noun. */
export const THOUSAND: CountedNoun = {
  singular: "ألف", dual: "ألفان", dualConstruct: "ألفا",
  plural: "آلاف", accusative: "ألفاً", gender: "m",
};
export const MILLION: CountedNoun = {
  singular: "مليون", dual: "مليونان", dualConstruct: "مليونا",
  plural: "ملايين", accusative: "مليوناً", gender: "m",
};
