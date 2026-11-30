/**
 * Arabic number words for amounts of money, as written on official letters and cheques
 * ("تسعة آلاف وخمسمئة درهم وخمسون فلساً").
 *
 * Arabic changes the counted noun with the number, so the noun is part of the calculation:
 *   1          the noun, then "واحد"                       درهم واحد
 *   2          the dual of the noun, with no number word    درهمان
 *   3 to 10    the number, then the plural                  ثلاثة دراهم
 *   11 to 99   the number, then the accusative singular     أحد عشر درهماً
 *   hundreds, thousands and millions: the singular          مئة درهم، ألف درهم
 * The last two digits decide the form (103 follows 3, 111 follows 11, 500 follows the hundreds).
 * A number ending in 01 or 02 is written the classical way, as in "ألف ليلة وليلة": the round part
 * with the noun, then the noun again: مئة درهم ودرهم واحد، مئة درهم ودرهمان.
 *
 * Thousands and millions are themselves counted nouns and follow the same rules (ألف، ألفان،
 * ثلاثة آلاف، أحد عشر ألفاً). Directly before the counted noun a dual drops its final nun and an
 * accusative its tanwin (مئتا درهم، ألفا درهم، أحد عشر ألف درهم).
 *
 * Numbers are in the nominative, the convention for an amount standing on its own. Whole numbers
 * from 0 to 999,999,999; amounts to two decimals. Pure, tested in arabic-numbers.test.ts.
 */

/** The forms of a noun that is being counted. */
type CountedNoun = {
  singular: string;
  dual: string;
  /** The dual directly before another noun, without its final nun. */
  dualConstruct: string;
  plural: string;
  /** The singular after 11 to 99. */
  accusative: string;
};

const DIRHAM: CountedNoun = {
  singular: "درهم",
  dual: "درهمان",
  dualConstruct: "درهما",
  plural: "دراهم",
  accusative: "درهماً",
};
const FILS: CountedNoun = {
  singular: "فلس",
  dual: "فلسان",
  dualConstruct: "فلسا",
  plural: "فلوس",
  accusative: "فلساً",
};
const THOUSAND: CountedNoun = {
  singular: "ألف",
  dual: "ألفان",
  dualConstruct: "ألفا",
  plural: "آلاف",
  accusative: "ألفاً",
};
const MILLION: CountedNoun = {
  singular: "مليون",
  dual: "مليونان",
  dualConstruct: "مليونا",
  plural: "ملايين",
  accusative: "مليوناً",
};

/** 1 to 10 as used before a masculine noun (dirham, fils, thousand and million are all masculine). */
const UNITS = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة"];
const TEENS = [
  "أحد عشر",
  "اثنا عشر",
  "ثلاثة عشر",
  "أربعة عشر",
  "خمسة عشر",
  "ستة عشر",
  "سبعة عشر",
  "ثمانية عشر",
  "تسعة عشر",
];
const TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const HUNDREDS = ["", "مئة", "مئتان", "ثلاثمئة", "أربعمئة", "خمسمئة", "ستمئة", "سبعمئة", "ثمانمئة", "تسعمئة"];
const TWO_HUNDRED_CONSTRUCT = "مئتا";

export const MAX_ARABIC_NUMBER = 999_999_999;

/** "و" joins the parts of a number and is written attached to the word that follows it. */
const and = (parts: string[]): string => parts.filter(Boolean).join(" و");

/** 1 to 99: units before tens ("خمسة وعشرون"). */
function underHundred(n: number): string {
  if (n <= 10) return UNITS[n];
  if (n < 20) return TEENS[n - 11];
  return and([UNITS[n % 10], TENS[Math.floor(n / 10)]]);
}

/** 1 to 999. With `construct`, an exact 200 is written "مئتا", ready for the noun that follows. */
function underThousand(n: number, construct: boolean): string {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const hundredWord = hundreds === 2 && rest === 0 && construct ? TWO_HUNDRED_CONSTRUCT : HUNDREDS[hundreds];
  return and([hundredWord, underHundred(rest)]);
}

/**
 * How many thousands or millions (1 to 999), with the scale word in the right form. `construct`
 * is true when the counted noun follows directly, so duals and accusatives take their short form.
 */
function countScale(count: number, scale: CountedNoun, construct: boolean): string {
  if (count === 1) return scale.singular;
  if (count === 2) return construct ? scale.dualConstruct : scale.dual;
  const lastTwo = count % 100;
  if (lastTwo === 0) return `${underThousand(count, true)} ${scale.singular}`;
  if (lastTwo <= 2) {
    return `${underThousand(count - lastTwo, true)} ${scale.singular} و${countScale(lastTwo, scale, construct)}`;
  }
  if (lastTwo <= 10) return `${underThousand(count, false)} ${scale.plural}`;
  return `${underThousand(count, false)} ${construct ? scale.singular : scale.accusative}`;
}

/** The number itself, 1 to 999,999,999. `construct` is true when a counted noun follows directly. */
function numberWords(n: number, construct: boolean): string {
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const units = n % 1000;
  return and([
    millions ? countScale(millions, MILLION, construct && thousands === 0 && units === 0) : "",
    thousands ? countScale(thousands, THOUSAND, construct && units === 0) : "",
    units ? underThousand(units, construct) : "",
  ]);
}

/** A whole number of dirhams or fils with the noun in the form the number requires. */
function countNoun(n: number, noun: CountedNoun): string {
  if (n === 0) return `صفر ${noun.singular}`;
  if (n === 1) return `${noun.singular} واحد`;
  if (n === 2) return noun.dual;
  const lastTwo = n % 100;
  if (lastTwo === 0) return `${numberWords(n, true)} ${noun.singular}`;
  if (lastTwo <= 2) return `${numberWords(n - lastTwo, true)} ${noun.singular} و${countNoun(lastTwo, noun)}`;
  if (lastTwo <= 10) return `${numberWords(n, false)} ${noun.plural}`;
  return `${numberWords(n, false)} ${noun.accusative}`;
}

function ensureWholeInRange(n: number): void {
  if (!Number.isInteger(n) || n < 0 || n > MAX_ARABIC_NUMBER) {
    throw new RangeError(`Arabic number words cover whole numbers from 0 to 999,999,999; got ${n}.`);
  }
}

/** A whole number in Arabic words, with no counted noun: 125 -> "مئة وخمسة وعشرون". */
export function arabicNumberWords(n: number): string {
  ensureWholeInRange(n);
  return n === 0 ? "صفر" : numberWords(n, false);
}

/** A whole number of dirhams: 3 -> "ثلاثة دراهم", 11 -> "أحد عشر درهماً", 2000 -> "ألفا درهم". */
export function arabicDirhams(n: number): string {
  ensureWholeInRange(n);
  return countNoun(n, DIRHAM);
}

/** A whole number of fils (0 to 99 in an amount): 50 -> "خمسون فلساً". */
export function arabicFils(n: number): string {
  ensureWholeInRange(n);
  return countNoun(n, FILS);
}

/**
 * An amount in dirhams and fils, rounded to two decimals: 9500.5 -> "تسعة آلاف وخمسمئة درهم وخمسون
 * فلساً". The sign is ignored (say separately who owes whom). Fils are left out when there are none,
 * and dirhams when the amount is under one dirham.
 */
export function arabicAmountInWords(amount: number): string {
  if (!Number.isFinite(amount)) throw new RangeError("Arabic amount in words needs a number.");
  const totalFils = Math.round(Math.abs(amount) * 100);
  const dirhams = Math.floor(totalFils / 100);
  const fils = totalFils % 100;
  ensureWholeInRange(dirhams);
  if (fils === 0) return countNoun(dirhams, DIRHAM);
  if (dirhams === 0) return countNoun(fils, FILS);
  return `${countNoun(dirhams, DIRHAM)} و${countNoun(fils, FILS)}`;
}
