// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a native
// speaker.
import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import { NATIONALITY_PARAMS } from "./arabicwords-nationality-pack";
import type { ParamValue, RuleParam, RulePack } from "./types";

/**
 * Words and limits for Arabic numbers, amounts and letter values. None
 * of it is law: the currency nouns, month names and titles are language
 * data authored by Claude and not yet read by a native speaker, so each
 * carries the convention status and the engine convention source.
 */
function conv(value: ParamValue): RuleParam {
  return { value, status: "convention",
    source: sourceOf("ENGINE_CONVENTION") };
}

const FORMS = ["singular", "dual", "dualConstruct", "plural",
  "accusative"] as const;

/** A counted noun: its five Arabic forms and its grammatical gender. */
function noun(prefix: string, forms: readonly string[], gender: string)
  : Record<string, RuleParam> {
  const out: Record<string, RuleParam> = { [`${prefix}.gender`]: conv(gender) };
  FORMS.forEach((f, i) => { out[`${prefix}.${f}`] = conv(forms[i]!); });
  return out;
}

/** The dirham and its subunit, with the English words for en output. */
const AED: Record<string, RuleParam> = {
  ...noun("AED.major", ["درهم", "درهمان", "درهما", "دراهم", "درهماً"], "m"),
  ...noun("AED.minor", ["فلس", "فلسان", "فلسا", "فلوس", "فلساً"], "m"),
  "AED.minorPerMajor": conv(100),
  "AED.en.majorOne": conv("dirham"),
  "AED.en.majorMany": conv("dirhams"),
  "AED.en.minorOne": conv("fils"),
  "AED.en.minorMany": conv("fils"),
};

/** Largest whole number of major units the grammar covers. */
const LIMITS: Record<string, RuleParam> = {
  maxWholeNumber: conv(999_999_999),
};

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

const DATES: Record<string, RuleParam> = Object.fromEntries(
  MONTHS.map((m, i) => [`month.${i + 1}`, conv(m)]));

/** Counted time words: one, two, a few (3 to 10), many (11 and over). */
const TIME: Record<string, RuleParam> = {
  "yearWord.one": conv("سنة واحدة"), "yearWord.two": conv("سنتان"),
  "yearWord.few": conv("سنوات"), "yearWord.many": conv("سنة"),
  "monthWord.one": conv("شهر واحد"), "monthWord.two": conv("شهران"),
  "monthWord.few": conv("أشهر"), "monthWord.many": conv("شهراً"),
  "service.underOneMonth": conv("أقل من شهر"),
  "service.joiner": conv("و"),
};

const TITLES: Record<string, RuleParam> = {
  "title.M": conv("السيد"), "title.F": conv("السيدة"),
};

const AR_WORDS_2026: RulePack = {
  id: "arabic-words",
  version: "2026-11-30",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  params: { ...AED, ...LIMITS, ...DATES, ...TIME, ...TITLES,
    ...NATIONALITY_PARAMS },
};

export const ARABIC_WORDS_PACKS: readonly RulePack[] =
  deepFreeze([AR_WORDS_2026]);
