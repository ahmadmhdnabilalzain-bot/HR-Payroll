import type { RulePack } from "../rules/types";

/** Grammatical gender of a counted noun (or of a person). */
export type NounGender = "m" | "f";

/** The forms of a noun that is being counted. */
export interface CountedNoun {
  singular: string;
  dual: string;
  /** The dual directly before another noun, without its final nun. */
  dualConstruct: string;
  plural: string;
  /** The singular after 11 to 99. */
  accusative: string;
  gender: NounGender;
}

/** Everything an amount in words needs for one currency. */
export interface CurrencyWords {
  code: string;
  major: CountedNoun;
  minor: CountedNoun;
  minorPerMajor: bigint;
  en: { majorOne: string; majorMany: string; minorOne: string;
    minorMany: string };
}

export interface WordsContext {
  pack: RulePack;
}
