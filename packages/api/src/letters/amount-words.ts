import {
  arabicAmountInWords,
  arabicWordsPackOn,
  englishAmountInWords,
} from "@payroll/engine/arabicwords";
import { EngineError, parseAed } from "@payroll/engine";
import { ApiError } from "../http/errors";

type Lang = "en" | "ar";

const AMOUNT = "input.amount";
const WORD_KEYS = ["input.amountWords", "input.amountWordsEn",
  "input.amountWordsAr"] as const;

/**
 * The words fields of a typed amount: the letter's own language, English
 * and Arabic (the Arabic is marked for native review). Empty when no
 * amount was typed, so a letter whose template does not use these
 * placeholders is untouched.
 */
export function amountWordsValues(inputs: Readonly<Record<string, string>>,
  lang: Lang, onDate: string): Record<string, string> {
  const raw = inputs[AMOUNT];
  if (raw === undefined || raw.trim() === "") return {};
  try {
    const amount = parseAed(raw.trim());
    const o = { pack: arabicWordsPackOn(onDate) };
    const en = englishAmountInWords(amount, o);
    const ar = arabicAmountInWords(amount, o);
    return { "input.amountWords": lang === "en" ? en : ar,
      "input.amountWordsEn": en, "input.amountWordsAr": ar };
  } catch (e) {
    if (e instanceof EngineError) {
      throw new ApiError("VALIDATION_FAILED", undefined,
        { fields: [`inputs.${AMOUNT}`] });
    }
    throw e;
  }
}

/**
 * Sets the words fields on `all`. The words are always derived: text
 * typed for them is dropped, so the words cannot differ from the figure.
 */
export function applyAmountWords(all: Record<string, string | null>,
  inputs: Readonly<Record<string, string>>, lang: Lang, onDate: string)
  : void {
  for (const k of WORD_KEYS) delete all[k];
  Object.assign(all, amountWordsValues(inputs, lang, onDate));
}
