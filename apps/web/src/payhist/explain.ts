import { fils } from "@payroll/engine";
import {
  money,
  text,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import type { Say } from "./words";

/** The change in basic on one row: after less before, to the fils. */
export function changeExplain(p: { employeeId: string; effective: string;
  basic: number; line: number; before: number | null; name: string;
  day: string }, say: Say): Explanation {
  const after = fils(BigInt(p.basic));
  const from = say("ex.from", { line: p.line });
  const steps: ExplainStep[] = p.before === null
    ? [{ text: say("ex.first"), value: text(p.day) }]
    : [{ text: say("ex.after"), value: money(after), op: "add" },
      { text: say("ex.before"), value: money(fils(BigInt(p.before))),
        op: "less" },
      { text: say("ex.change"), value: money(fils(after -
        BigInt(p.before))), op: "total" }];
  return {
    id: `salary-history:${p.employeeId}:${p.effective}`,
    title: say("ex.title"), subject: p.name,
    summary: p.before === null ? say("ex.first") : say("ex.summary"),
    result: { label: say("ex.change"), value: p.before === null
      ? text(p.day) : money(fils(after - BigInt(p.before))) },
    inputs: [
      { label: say("ex.after"), value: money(after), from },
      ...(p.before === null ? [] : [{ label: say("ex.before"),
        value: money(fils(BigInt(p.before))), from: say("ex.scope") }]),
    ],
    rules: [{ text: say("ex.rule"), status: "convention",
      statusLabel: null, citation: say("ex.cite") }],
    steps, notComputed: [], scope: say("ex.scope"),
  };
}
