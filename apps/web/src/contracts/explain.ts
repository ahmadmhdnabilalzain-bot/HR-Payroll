import type { Explanation, ExplainRule } from "../components/explain";
import { count, text } from "../components/explain";
import type { Say, WordKey } from "./words";

/**
 * "How was this worked out" for every Contracts figure and page. Each
 * line of the working is a contract (or obligation) that was counted, so
 * the working adds up to the figure and the panel's own sum check holds
 * it. Texts hold references and titles, never a value or a contact.
 */
export interface ExplainIn {
  say: Say;
  id: string;
  title: string;
  subject: string;
  summary: string;
  /** One line per thing counted. */
  items: readonly string[];
  /** Word keys of the rules used (the panel's "Rules used"). */
  rules: readonly WordKey[];
  /** Day and lead times that went in, as label and text. */
  inputs?: readonly { label: string; value: string }[];
}

const rule = (say: Say, k: WordKey): ExplainRule => ({ text: say(k),
  status: "convention", statusLabel: null, citation: null });

export function countExplain(e: ExplainIn): Explanation {
  const { say } = e;
  const n = e.items.length;
  const words = (k: number): string => say("x.items", { n: k });
  return { id: e.id, title: e.title, subject: e.subject,
    summary: e.summary,
    result: { label: say("x.total"), value: count(n, words(n)) },
    inputs: (e.inputs ?? []).map((i) => ({ label: i.label,
      value: text(i.value), from: say("x.from") })),
    rules: e.rules.map((k) => rule(say, k)),
    steps: [...e.items.map((t) => ({ text: t, op: "add" as const,
      value: count(1, words(1)) })),
    { text: say("x.total"), op: "total" as const,
      value: count(n, words(n)) }],
    notComputed: [say("x.not")], scope: say("x.scope") };
}
