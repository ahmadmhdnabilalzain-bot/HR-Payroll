import { deepFreeze } from "../freeze";
import { formatAed, fils } from "../money";
import { AR } from "./messages.ar";
import type { JetFinding } from "./types";

export { AR };

/**
 * Wording for each finding code. A finding selects a journal for a
 * person to look at; it says nothing about whether the entry is right.
 */
export const EN: Record<string, string> = deepFreeze({
  LARGE_MANUAL: "Large manual journal of {total}",
  POSTED_AFTER_YEAR_END: "Posted after the year end",
  POSTED_LATE_AFTER_MONTH: "Posted {days} days after its month ended",
  DATED_ON_HOLIDAY: "Dated on {name}",
  DATED_ON_WEEKEND: "Dated on a weekend",
  POSTED_ON_HOLIDAY: "Posted on {name}",
  POSTED_ON_WEEKEND: "Posted on a weekend",
  RARE_PREPARER: "Prepared by {user}, who rarely posts manual journals " +
    "({entries})",
  ROUND_AMOUNT: "Round amount of {total}",
  NO_NARRATION: "Narration is empty or generic",
  BACKDATED: "Dated {days} days before the day it was entered",
});

const MONEY = new Set(["total"]);

/** The wording of one finding in English or Arabic. */
export function findingText(f: JetFinding, lang: "en" | "ar"): string {
  const text = (lang === "ar" ? AR : EN)[f.code] ?? f.code;
  return text.replace(/\{(\w+)\}/g, (m, k: string) => {
    const v = f.params[k];
    if (v === undefined) return m;
    return MONEY.has(k) ? formatAed(fils(BigInt(v))) : v;
  });
}
