import type { MergeFieldDef } from "./merge-fields";

/**
 * Letter fields for a typed amount and its words. `input.amount` is
 * typed; the three words fields are derived from it (the letter's own
 * language, English, Arabic) and any text typed for them is ignored.
 * No starter letter uses them, so existing letters do not change.
 */
const input = (key: string, kind: MergeFieldDef["kind"])
  : MergeFieldDef => ({ key, kind, salary: false, source: "input" });

export const AMOUNT_WORDS_FIELDS: readonly MergeFieldDef[] = Object.freeze([
  input("input.amount", "money"),
  input("input.amountWords", "text"),
  input("input.amountWordsEn", "text"),
  input("input.amountWordsAr", "text"),
]);
