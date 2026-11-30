import { deepFreeze } from "../freeze";
import { formatAed } from "../money";
import { AR } from "./messages.ar";
import type { FineLine } from "./types";

export { AR };

/** Wording for a fine line: keys and {placeholders} match in both. */
export const EN: Record<string, string> = deepFreeze({
  "line.full": "{label}",
  "line.partial": "{label}: {taken} of {remaining} taken (monthly fine " +
    "limit {limit}), {carried} carried to next month",
});

function fill(text: string, params: Record<string, string>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => params[k] ?? m);
}

/** The payslip wording of one fine line, in English or Arabic. */
export function fineLineText(line: FineLine, lang: "en" | "ar"): string {
  const set = lang === "ar" ? AR : EN;
  const key = line.carried === 0n ? "line.full" : "line.partial";
  return fill(set[key] ?? key, { label: line.label,
    taken: formatAed(line.taken), remaining: formatAed(line.remaining),
    limit: formatAed(line.limit), carried: formatAed(line.carried) });
}
