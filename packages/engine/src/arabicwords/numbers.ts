// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a native
// speaker.
import { EngineError } from "../errors";
import {
  AND, HUNDREDS, MILLION, ONE_AFTER, TEENS, TENS, THOUSAND,
  TWO_HUNDRED_CONSTRUCT, UNITS, ZERO,
} from "./lexicon";
import type { CountedNoun, NounGender } from "./types";

/**
 * Arabic changes the counted noun with the number, so the noun is part
 * of the calculation:
 *   1          the noun, then "one"            (singular, one)
 *   2          the dual of the noun, no number word
 *   3 to 10    the number, then the plural
 *   11 to 99   the number, then the accusative singular
 *   100, 1000, 1,000,000 and their multiples: the singular
 * The last two digits decide (103 follows 3, 111 follows 11). A number
 * ending in 01 or 02 is written the classical way: the round part with
 * the noun, then the noun again. Thousands and millions follow the same
 * rules, and directly before the counted noun a dual drops its final
 * nun and an accusative its tanwin. Numbers are nominative.
 *
 * Gender: 1 and 2 agree with the noun; 3 to 10 take the opposite form
 * (the form with the final ta marbuta for a masculine noun); the units
 * inside 11 to 19 and 21 to 99 follow the same rule. Hundreds, tens and
 * the scale nouns (thousand, million, masculine) do not change.
 */
const and = (parts: string[]): string => parts.filter(Boolean).join(` ${AND}`);

function underHundred(n: number, g: NounGender): string {
  if (n <= 10) return UNITS[g][n]!;
  if (n < 20) return TEENS[g][n - 11]!;
  return and([UNITS[g][n % 10]!, TENS[Math.floor(n / 10)]!]);
}

function underThousand(n: number, construct: boolean, g: NounGender)
  : string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const word = hundreds === 2 && rest === 0 && construct
    ? TWO_HUNDRED_CONSTRUCT : HUNDREDS[hundreds]!;
  return and([word, underHundred(rest, g)]);
}

/** How many thousands or millions (1 to 999), scale word in its form. */
function countScale(count: number, scale: CountedNoun, construct: boolean)
  : string {
  if (count === 1) return scale.singular;
  if (count === 2) return construct ? scale.dualConstruct : scale.dual;
  const last = count % 100;
  if (last === 0) return `${underThousand(count, true, "m")} ${scale.singular}`;
  if (last <= 2) {
    const head = underThousand(count - last, true, "m");
    return `${head} ${scale.singular} ${AND}${countScale(last, scale,
      construct)}`;
  }
  const head = underThousand(count, false, "m");
  if (last <= 10) return `${head} ${scale.plural}`;
  return `${head} ${construct ? scale.singular : scale.accusative}`;
}

/** The number itself, 1 to 999,999,999. */
function numberWords(n: number, construct: boolean, g: NounGender): string {
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const units = n % 1000;
  return and([
    millions ? countScale(millions, MILLION,
      construct && thousands === 0 && units === 0) : "",
    thousands ? countScale(thousands, THOUSAND,
      construct && units === 0) : "",
    units ? underThousand(units, construct, g) : "",
  ]);
}

function countNoun(n: number, noun: CountedNoun): string {
  const g = noun.gender;
  if (n === 0) return `${ZERO} ${noun.singular}`;
  if (n === 1) return `${noun.singular} ${ONE_AFTER[g]}`;
  if (n === 2) return noun.dual;
  const last = n % 100;
  if (last === 0) return `${numberWords(n, true, g)} ${noun.singular}`;
  if (last <= 2) {
    const head = numberWords(n - last, true, g);
    return `${head} ${noun.singular} ${AND}${countNoun(last, noun)}`;
  }
  if (last <= 10) return `${numberWords(n, false, g)} ${noun.plural}`;
  return `${numberWords(n, false, g)} ${noun.accusative}`;
}

function toSmall(n: bigint, max: bigint): number {
  if (typeof n !== "bigint" || n < 0n || n > max) {
    throw new EngineError("NUMBER_OUT_OF_RANGE",
      "Arabic number words cover whole numbers from 0 to the pack limit",
      { value: String(n), max: String(max) });
  }
  return Number(n);
}

/** A whole number in words, no counted noun: 125 -> hundred and so on. */
export function arabicNumberWords(n: bigint, max: bigint,
  gender: NounGender = "m"): string {
  const v = toSmall(n, max);
  return v === 0 ? ZERO : numberWords(v, false, gender);
}

/** A whole number with the counted noun in the form the number needs. */
export function arabicCounted(n: bigint, noun: CountedNoun, max: bigint)
  : string {
  return countNoun(toSmall(n, max), noun);
}
