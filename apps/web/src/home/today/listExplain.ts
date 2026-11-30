import { COUNT_RULE, one, sumExplain } from "../../components/explain/sum";
import { count } from "../../components/explain/types";
import type { Explanation } from "../../components/explain/types";

/**
 * A count on Home as its working: each item counted once, then the
 * total. Built from the very list the screen counts, so the figure and
 * its working cannot differ. A lazy chunk (listExplainLoad.ts), as the
 * other workings are.
 */
export interface ListSpec {
  id: string;
  title: string;
  subject: string;
  summary: string;
  resultLabel: string;
  items: readonly string[];
  scope: string;
}

const items = (n: number): string => `${n} ${n === 1 ? "item" : "items"}`;

export function listExplain(spec: ListSpec): Explanation {
  return sumExplain({ id: spec.id, title: spec.title,
    subject: spec.subject, summary: spec.summary,
    resultLabel: spec.resultLabel, countText: items,
    parts: spec.items.map((x) => one(x)), rules: [COUNT_RULE],
    scope: spec.scope });
}

/** A count made of counts (documents, cases, checks), each a line. */
export function countsExplain(spec: Omit<ListSpec, "items"> & {
  parts: readonly { text: string; n: number }[] }): Explanation {
  return sumExplain({ id: spec.id, title: spec.title,
    subject: spec.subject, summary: spec.summary,
    resultLabel: spec.resultLabel, countText: items,
    parts: spec.parts.map((x) => ({ text: x.text,
      value: count(x.n, items(x.n)) })), rules: [COUNT_RULE],
    scope: spec.scope });
}
