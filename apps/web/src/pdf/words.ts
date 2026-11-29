import type { MessageKey, T } from "../i18n/t";
import type { ExplainWords } from "./explain";

const STATUS: Record<string, MessageKey> = {
  official: "explain.official", secondary: "explain.secondary",
  convention: "explain.convention",
  unsourced: "explain.unsourced",
};

/** The explain panel's headings, for a working in a PDF. */
export function explainWords(t: T): ExplainWords {
  return { working: t("explain.working"), inputs: t("explain.inputs"),
    rules: t("explain.rules"), notDone: t("explain.notDone"),
    limit: t("explain.limit"),
    status: (x) => STATUS[x] === undefined ? x : t(STATUS[x]) };
}
