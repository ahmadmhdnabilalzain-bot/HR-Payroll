import type { MessageKey, T } from "../i18n/t";
import type { Lang } from "../i18n/types";
import type { ExplainWords } from "./explain";

const STATUS: Record<string, MessageKey> = {
  official: "explain.official", secondary: "explain.secondary",
  convention: "explain.convention",
  unsourced: "explain.unsourced",
};

/**
 * The working's table headings, which the catalogue has no keys for.
 * NEEDS NATIVE REVIEW: the Arabic is authored by Claude, checked by the
 * advisor method, not native reviewed.
 */
const COLS: Record<Lang, NonNullable<ExplainWords["cols"]>> = {
  en: { step: "Step", amount: "Amount", input: "Input", from: "From",
    value: "Value" },
  ar: { step: "الخطوة", amount: "المبلغ", input: "المدخل", from: "المصدر",
    value: "القيمة" },
};

/** The explain panel's headings, for a working in a PDF. */
export function explainWords(t: T, lang: Lang = "en"): ExplainWords {
  return { working: t("explain.working"), inputs: t("explain.inputs"),
    rules: t("explain.rules"), notDone: t("explain.notDone"),
    limit: t("explain.limit"), cols: COLS[lang],
    status: (x) => STATUS[x] === undefined ? x : t(STATUS[x]) };
}
