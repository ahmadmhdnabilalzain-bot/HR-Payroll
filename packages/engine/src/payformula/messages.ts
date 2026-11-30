/**
 * Wording of the pay-formula errors and the pro-rata line, kept out of
 * the logic (which returns stable codes and string details). Same keys
 * and same {placeholders} in both catalogues.
 */
export const EN: Readonly<Record<string, string>> = {
  FORMULA_TOO_LONG: "The formula is too long: at most {max} characters.",
  FORMULA_CHARACTER: "\"{text}\" is not allowed in a formula.",
  FORMULA_EMPTY: "The formula is empty.",
  FORMULA_UNEXPECTED: "Unexpected \"{text}\" in the formula.",
  FORMULA_ENDS_EARLY: "The formula ends too early.",
  FORMULA_BRACKET: "A bracket in the formula is not closed.",
  FORMULA_FUNCTION: "{name} is not a function the formula can use.",
  FORMULA_ARITY: "{name} takes {count} value(s).",
  FORMULA_UNKNOWN_NAME: "{name} is not a known element code or value.",
  FORMULA_NUMBER_PRECISION: "The number {text} has too many decimals.",
  ELEMENT_CIRCULAR:
    "Element {code} refers to itself through other elements.",
  ONE_OFF_ELEMENT_MISSING:
    "The one-off entry {entryId} refers to an element that is gone.",
  PRORATA_LINE: "{from} to {to}: {monthly} a month",
};

/** Fills {placeholders} from string details; unknown ones stay. */
export function describe(catalogue: Readonly<Record<string, string>>,
  code: string, detail: Readonly<Record<string, string>> = {}): string {
  const text = catalogue[code] ?? code;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => detail[k] ?? m);
}
