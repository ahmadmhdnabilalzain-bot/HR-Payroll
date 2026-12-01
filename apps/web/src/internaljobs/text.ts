import type { Lang } from "../i18n/types";
import { formatDate } from "../i18n/format";
import type { PositionView } from "./model";
import { fill, pick, W } from "./words";

/** The line that says where a position stands in its window. */
export function windowText(p: Pick<PositionView, "internal" | "closesOn">,
  lang: Lang): string {
  if (!p.internal || p.closesOn === null) return pick(W.external, lang);
  return fill(pick(W.internalFirst, lang),
    { date: formatDate(p.closesOn, lang) });
}
