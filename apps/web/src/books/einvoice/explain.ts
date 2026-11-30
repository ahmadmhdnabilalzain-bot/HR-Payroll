import { fils } from "@payroll/engine";
import type { Explanation, ExplainInput, ExplainStep }
  from "../../components/explain";
import type { Read } from "./read";
import type { Say } from "./words";

const money = (n: number | bigint) =>
  ({ kind: "money" as const, fils: fils(BigInt(n)) });

/**
 * "Why this number" for the totals tie-out: every figure the page adds,
 * with the element of the file it was read from. Nothing is worked out
 * for the file; the lines are added and set beside what it states.
 */
export function tieExplanation(r: Read, say: Say): Explanation {
  const at = (path: string | null): string => path === null || path === ""
    ? say("ex.from.missing") : say("ex.from", { path });
  const inputs: ExplainInput[] = [];
  const nets: ExplainStep[] = [];
  const vats: ExplainStep[] = [];
  r.lines.forEach((l, i) => {
    const n = i + 1;
    inputs.push({ label: say("ex.in.line", { n }), value: money(l.net),
      from: at(l.netPath) });
    nets.push({ text: say("ex.in.line", { n }), value: money(l.net),
      op: "add" });
    if (l.vat !== null) {
      inputs.push({ label: say("ex.in.lineVat", { n }),
        value: money(l.vat), from: at(l.vatPath) });
      vats.push({ text: say("ex.in.lineVat", { n }),
        value: money(l.vat), op: "add" });
    }
  });
  const path = (name: string): string | null => r.reading.totals
    .find((f) => f.name === name)?.path ?? null;
  inputs.push({ label: say("ex.in.net"), value: money(r.stated.net),
    from: at(path("net")) },
  { label: say("ex.in.vat"), value: money(r.stated.vat),
    from: at(path("vat")) });
  if (r.stated.gross !== null) {
    inputs.push({ label: say("ex.in.gross"),
      value: money(r.stated.gross), from: at(path("gross")) });
  }
  const t = r.tie;
  const steps: ExplainStep[] = [...nets,
    { text: say("ex.step.linesNet"), value: money(t.linesNet),
      op: "total" },
    ...vats,
    { text: say("ex.step.linesVat"), value: money(t.linesVat),
      op: "total" },
    { text: say("ex.step.linesNet"), value: money(t.linesNet),
      op: "add" },
    { text: say("ex.step.linesVat"), value: money(t.linesVat),
      op: "add" },
    { text: say("ex.step.total"), value: money(t.linesTotal),
      op: "total" }];
  return { id: `einvoice-tie:${r.digest.slice(0, 12)}`,
    title: say("ex.title"), subject: say("ex.subject",
      { name: r.fileName }), summary: say("ex.summary"),
    result: { label: say("ex.result"), value: money(t.linesTotal) },
    inputs,
    rules: [{ text: say("ex.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps, notComputed: [say("ex.not1"), say("ex.not2")],
    scope: say("ex.scope") };
}
