import { fils } from "@payroll/engine";
import {
  money,
  text,
  type Explanation,
  type ExplainStep,
} from "../components/explain/types";

/** One line of a working: added to the result, or taken from it. */
export interface Part { text: string; fils: number; op: "add" | "less" }

const m = (n: number) => money(fils(BigInt(n)));

/** The result of a list of parts, in whole fils. */
export const resultOf = (parts: readonly Part[]): number =>
  parts.reduce((a, p) => a + (p.op === "add" ? p.fils : -p.fils), 0);

/**
 * The working behind a budget figure: each part, then the total. The
 * steps are checked to add up (components/explain/types.ts), so the
 * drawer can never show a sum that does not add up. Words arrive in the
 * reader's language; the money is drawn by <Money>, so Hide amounts
 * hides it here too.
 */
export function working(o: { id: string; title: string; subject: string;
  summary: string; result: string; parts: readonly Part[]; rule: string;
  scope: string; from: string; notComputed?: string[] }): Explanation {
  const total = resultOf(o.parts);
  const steps: ExplainStep[] = [...o.parts.map((p): ExplainStep => ({
    text: p.text, value: m(p.fils), op: p.op })),
  { text: o.result, value: m(total), op: "total" }];
  return { id: o.id, title: o.title, subject: o.subject,
    summary: o.summary, result: { label: o.result, value: m(total) },
    inputs: o.parts.map((p) => ({ label: p.text, value: m(p.fils),
      from: o.from })),
    rules: [{ text: o.rule, status: "convention", statusLabel: null,
      citation: null }],
    steps, notComputed: o.notComputed ?? [], scope: o.scope };
}

/** A figure that is a plain sentence (a count or a note). */
export const sentence = (s: string) => text(s);
