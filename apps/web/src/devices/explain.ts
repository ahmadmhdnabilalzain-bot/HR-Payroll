import { count, type Explanation } from "../components/explain";
import type { T } from "../i18n/t";
import type { PunchCounts } from "./model";

/**
 * Why this many punches wait: every punch imported, less those matched
 * to a person and those declined. A count working that adds up (the
 * explain panel's sum check), in the reader's language.
 */
export function waitingExplanation(c: PunchCounts, t: T): Explanation {
  const n = (v: number) => count(v, String(v));
  return {
    id: "devices:waiting",
    title: t("devices.exTitle"),
    subject: t("devices.exSubject"),
    summary: t("devices.exSummary"),
    result: { label: t("devices.exWaiting"), value: n(c.awaiting) },
    inputs: [{ label: t("devices.exImported"), value: n(c.imported),
      from: t("devices.exFrom") }],
    rules: [{ text: t("devices.exRule"), status: "convention",
      statusLabel: null, citation: t("devices.exCitation") }],
    steps: [
      { text: t("devices.exImported"), value: n(c.imported), op: "add" },
      { text: t("devices.exMatched"), value: n(c.matched), op: "less" },
      { text: t("devices.exDeclined"), value: n(c.declined), op: "less" },
      { text: t("devices.exWaiting"), value: n(c.awaiting), op: "total" },
    ],
    notComputed: [],
    scope: t("devices.exScope"),
  };
}
