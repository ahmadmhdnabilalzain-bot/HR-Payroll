import { EngineError } from "../errors";
import type { Fils } from "../money";
import { selectPack, requireParam } from "../rules/select";
import type { RulePack } from "../rules/types";
import { ARABIC_WORDS_PACKS } from "../rules/arabicwords-pack";
import { englishNumberWords } from "./english";
import { AND } from "./lexicon";
import { arabicCounted, arabicNumberWords } from "./numbers";
import type { CountedNoun, CurrencyWords, NounGender } from "./types";

/** The words pack in force on an ISO date. */
export function arabicWordsPackOn(onDate: string): RulePack {
  return selectPack(ARABIC_WORDS_PACKS, onDate);
}

const text = (pack: RulePack, key: string): string =>
  String(requireParam(pack, key).value);

function nounOf(pack: RulePack, prefix: string): CountedNoun {
  const g = text(pack, `${prefix}.gender`);
  return {
    singular: text(pack, `${prefix}.singular`),
    dual: text(pack, `${prefix}.dual`),
    dualConstruct: text(pack, `${prefix}.dualConstruct`),
    plural: text(pack, `${prefix}.plural`),
    accusative: text(pack, `${prefix}.accusative`),
    gender: g === "f" ? "f" : "m",
  };
}

/** The largest whole number of major units the grammar covers. */
export function maxWholeNumber(pack: RulePack): bigint {
  return BigInt(Number(requireParam(pack, "maxWholeNumber").value));
}

/** A currency's words from the pack; an unlisted code is refused. */
export function currencyWords(pack: RulePack, code: string): CurrencyWords {
  if (!Object.hasOwn(pack.params, `${code}.major.singular`)) {
    throw new EngineError("UNKNOWN_CURRENCY",
      "no currency words are listed for this code", { code });
  }
  const en = (k: string) => text(pack, `${code}.en.${k}`);
  return {
    code,
    major: nounOf(pack, `${code}.major`),
    minor: nounOf(pack, `${code}.minor`),
    minorPerMajor: BigInt(Number(
      requireParam(pack, `${code}.minorPerMajor`).value)),
    en: { majorOne: en("majorOne"), majorMany: en("majorMany"),
      minorOne: en("minorOne"), minorMany: en("minorMany") },
  };
}

export interface AmountOptions {
  pack: RulePack;
  /** Currency code in the pack; default AED. */
  currency?: string;
}

interface Split { major: bigint; minor: bigint }

/**
 * Splits bigint minor units; the sign is ignored (say separately who
 * owes whom). Exact: nothing is rounded.
 */
function split(amount: Fils, per: bigint): Split {
  const abs = amount < 0n ? -amount : amount;
  return { major: abs / per, minor: abs % per };
}

/**
 * An amount in Arabic words: "تسعة آلاف وخمسمئة درهم وخمسون فلساً".
 * Minor units are left out when there are none, and major units when
 * the amount is under one.
 */
export function arabicAmountInWords(amount: Fils, o: AmountOptions)
  : string {
  const cur = currencyWords(o.pack, o.currency ?? "AED");
  const max = maxWholeNumber(o.pack);
  const { major, minor } = split(amount, cur.minorPerMajor);
  if (minor === 0n) return arabicCounted(major, cur.major, max);
  if (major === 0n) return arabicCounted(minor, cur.minor, max);
  return `${arabicCounted(major, cur.major, max)} ${AND}` +
    arabicCounted(minor, cur.minor, max);
}

/** British English words: "Nine thousand five hundred dirhams and ...". */
export function englishAmountInWords(amount: Fils, o: AmountOptions)
  : string {
  const cur = currencyWords(o.pack, o.currency ?? "AED");
  const max = maxWholeNumber(o.pack);
  const { major, minor } = split(amount, cur.minorPerMajor);
  if (major > max) {
    throw new EngineError("NUMBER_OUT_OF_RANGE",
      "amount is above the limit the words cover",
      { value: String(major), max: String(max) });
  }
  const part = (n: bigint, one: string, many: string) =>
    `${englishNumberWords(Number(n))} ${n === 1n ? one : many}`;
  const parts: string[] = [];
  if (major > 0n || minor === 0n) {
    parts.push(part(major, cur.en.majorOne, cur.en.majorMany));
  }
  if (minor > 0n) parts.push(part(minor, cur.en.minorOne, cur.en.minorMany));
  const line = parts.join(" and ");
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/** A whole number in Arabic words, no counted noun. */
export function arabicWholeNumber(n: bigint, pack: RulePack,
  gender: NounGender = "m"): string {
  return arabicNumberWords(n, maxWholeNumber(pack), gender);
}

/** A count of one noun, in the form the number needs. */
export function arabicCountedNoun(n: bigint, noun: CountedNoun,
  pack: RulePack): string {
  return arabicCounted(n, noun, maxWholeNumber(pack));
}
