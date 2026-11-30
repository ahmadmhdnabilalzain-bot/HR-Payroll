import {
  count,
  text,
  type Explanation,
  type ExplainStep,
} from "../components/explain/types";
import type { Say } from "./words";

/**
 * An explanation for every count (the explain drawer). The working is
 * a sum of whole numbers that the contract check adds up: each count
 * says what went in, from where, and the company's rule behind it.
 */
export interface Part { text: string; n: number; op: "add" | "less" }

export function explainCount(say: Say, id: string, title: string,
  subject: string, n: number, parts: readonly Part[],
  ruleTexts: readonly string[], from: string): Explanation {
  const words = (k: number): string => `${k}`;
  const steps: ExplainStep[] = parts.map((p) => ({ text: p.text,
    value: count(p.n, words(p.n)), op: p.op }));
  steps.push({ text: title, value: count(n, words(n)), op: "total" });
  return { id: `docgaps:${id}`, title, subject,
    summary: say("eHow"),
    result: { label: title, value: count(n, words(n)) },
    inputs: parts.map((p) => ({ label: p.text,
      value: text(words(p.n)), from })),
    rules: ruleTexts.map((r) => ({ text: r, status: "convention" as const,
      statusLabel: null, citation: say("eRuleCite") })),
    steps, notComputed: [], scope: say("eScope") };
}
