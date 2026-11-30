import { fils } from "@payroll/engine";
import {
  count,
  money,
  type ExplainStep,
  type Explanation,
} from "../components/explain/types";
import type { Asset, Fils } from "./model";
import { monthlyAmounts } from "./schedule";
import type { Say } from "./words";
import { accumulatedOf, postedRuns, type World } from "./world";

const F = (n: Fils) => money(fils(BigInt(n)));

const RULE = (say: Say) => [{ text: say("method.formula"),
  status: "convention" as const, statusLabel: null,
  citation: say("explain.convention") },
{ text: say("method.rounding"), status: "convention" as const,
  statusLabel: null, citation: say("explain.convention") }];

function base(say: Say, id: string, title: string, subject: string,
  summary: string, value: Fils, label: string): Explanation {
  return { id, title, subject, summary,
    result: { label, value: F(value) }, inputs: [], rules: RULE(say),
    steps: [], notComputed: [say("explain.notTax")],
    scope: say("explain.scope") };
}

/** Why an asset's accumulated depreciation is what it is. */
export function accumulatedWhy(say: Say, w: World, a: Asset)
  : Explanation {
  const runs = postedRuns(w).filter((r) => r.lines.some((l) =>
    l.assetId === a.id));
  const acc = accumulatedOf(w, a);
  const e = base(say, `fa:acc:${a.id}`, say("explain.accTitle"), a.tag,
    say("explain.accSummary"), acc, say("explain.accLabel"));
  const steps: ExplainStep[] = [];
  if (a.opening > 0) steps.push({ text: say("explain.opening"),
    value: F(a.opening), op: "add" });
  for (const r of runs) steps.push({ text: say("explain.runStep",
    { month: r.month }), value: F(r.lines.filter((l) =>
    l.assetId === a.id).reduce((n, l) => n + l.amount, 0)), op: "add" });
  steps.push({ text: say("explain.accTotal"), value: F(acc),
    op: "total" });
  return { ...e, steps, inputs: [
    { label: say("explain.cost"), value: F(a.cost),
      from: say("explain.fromRegister") },
    { label: say("explain.life"), value: count(a.life, say(
      "explain.months", { n: a.life })), from: say("explain.fromRegister") }] };
}

/** Why an asset's net book value is what it is: cost less accumulated. */
export function nbvWhy(say: Say, w: World, a: Asset): Explanation {
  const acc = accumulatedOf(w, a);
  const e = base(say, `fa:nbv:${a.id}`, say("explain.nbvTitle"), a.tag,
    say("explain.nbvSummary"), a.cost - acc, say("explain.nbvLabel"));
  const m = monthlyAmounts(a);
  return { ...e, inputs: [
    { label: say("explain.cost"), value: F(a.cost),
      from: say("explain.fromRegister") },
    { label: say("explain.residual"), value: F(a.residual),
      from: say("explain.fromRegister") },
    { label: say("explain.monthly"), value: F(m.each),
      from: say("explain.fromFormula") }],
  steps: [{ text: say("explain.cost"), value: F(a.cost), op: "add" },
    { text: say("explain.accLabel"), value: F(acc), op: "less" },
    { text: say("explain.nbvLabel"), value: F(a.cost - acc),
      op: "total" }] };
}

/** Why a category's three figures, or a total, are what they are. */
export function sumWhy(say: Say, id: string, title: string,
  parts: { label: string; n: Fils }[], total: Fils): Explanation {
  const e = base(say, id, title, say("explain.wholeRegister"),
    say("explain.sumSummary"), total, title);
  return { ...e, inputs: parts.map((p) => ({ label: p.label,
    value: F(p.n), from: say("explain.fromRegister") })),
  steps: [...parts.map((p): ExplainStep => ({ text: p.label,
    value: F(p.n), op: "add" })),
  { text: title, value: F(total), op: "total" }] };
}

/** Why a month's charge is what it is: each asset's monthly amount. */
export function runSumWhy(say: Say, month: string, lines: { tag: string;
  n: Fils }[], total: Fils): Explanation {
  const e = base(say, `fa:run:${month}`, say("explain.runTitle", { month }),
    month, say("explain.runSummary"), total, say("explain.runLabel"));
  return { ...e, inputs: [{ label: say("explain.assets"),
    value: count(lines.length, say("explain.nAssets",
      { n: lines.length })), from: say("explain.fromRegister") }],
  steps: [...lines.map((l): ExplainStep => ({ text: l.tag, value: F(l.n),
    op: "add" })), { text: say("explain.runLabel"), value: F(total),
    op: "total" }] };
}

/** Why a disposal's gain or loss is what it is: proceeds less the net
 * book value at the date. A loss is a negative figure. */
export function disposalWhy(say: Say, a: Asset): Explanation | undefined {
  const d = a.disposal;
  if (d === null) return undefined;
  const nbv = a.cost - d.accumulated;
  const e = base(say, `fa:disp:${a.id}`, say("explain.dispTitle"), a.tag,
    say("explain.dispSummary"), d.result, d.result >= 0
      ? say("explain.gain") : say("explain.loss"));
  return { ...e, inputs: [
    { label: say("explain.proceeds"), value: F(d.proceeds),
      from: say("explain.fromDisposal") },
    { label: say("explain.cost"), value: F(a.cost),
      from: say("explain.fromRegister") },
    { label: say("explain.accLabel"), value: F(d.accumulated),
      from: say("explain.fromRuns") }],
  steps: [{ text: say("explain.cost"), value: F(a.cost), op: "add" },
    { text: say("explain.accLabel"), value: F(d.accumulated), op: "less" },
    { text: say("explain.nbvLabel"), value: F(nbv), op: "total" },
    { text: say("explain.proceeds"), value: F(d.proceeds), op: "add" },
    { text: say("explain.nbvLabel"), value: F(nbv), op: "less" },
    { text: d.result >= 0 ? say("explain.gain") : say("explain.loss"),
      value: F(d.result), op: "total" }] };
}
