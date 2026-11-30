import type { Explanation, ExplainStep } from "../components/explain";
import type { Item, Movement } from "./model";
import type { CountLineView } from "./counts";
import type { Say } from "./words";

const count = (n: number, text: string) => ({ kind: "count" as const, n,
  text });

/**
 * One count line explained. Movements since the freeze are listed, in
 * order, and applied on top: the adjustment is counted less the system
 * AT THE FREEZE, never less the system now. Counts only, no amount.
 */
export function lineExplanation(say: Say, item: Item,
  view: CountLineView, moves: readonly Movement[]): Explanation {
  const u = (n: number): string => say("x.units", { n });
  const since = moves.map((m): ExplainStep => ({
    text: `${say("cnt.x.since")}: ${m.date}, ${say(`x.k.${m.kind}`)}`,
    op: m.dir === 1 ? "add" : "less", value: count(m.qty, u(m.qty)) }));
  const expected = view.snap + view.since;
  const done = view.variance !== null && view.counted !== null;
  const common = { id: `count-line:${item.id}:${view.snap}`,
    subject: `${item.code} ${item.name}`, title: say("cnt.x.title"),
    rules: [{ text: say("x.ruleAvg"), status: "convention" as const,
      statusLabel: null, citation: null }],
    scope: say("x.scope"), notComputed: [say("x.notComputed")] };
  if (!done) {
    return { ...common, summary: say("cnt.x.summaryOpen"),
      result: { label: say("cnt.x.expected"),
        value: count(expected, u(expected)) },
      inputs: [],
      steps: [{ text: say("cnt.x.freeze"), op: "add",
        value: count(view.snap, u(view.snap)) }, ...since,
      { text: say("cnt.x.expected"), op: "total",
        value: count(expected, u(expected)) }] };
  }
  const v = view.variance!;
  const counted = view.counted!;
  const after = counted + view.since;
  return { ...common, id: `${common.id}:${counted}`,
    summary: say("cnt.x.summaryDone"),
    result: { label: say("cnt.x.variance"), value: count(v, u(v)) },
    inputs: [
      { label: say("cnt.x.freeze"), value: count(view.snap,
        u(view.snap)), from: say("cnt.x.source") },
      { label: say("cnt.x.counted"), value: count(counted, u(counted)),
        from: say("cnt.x.source") },
      { label: say("cnt.x.expected"), value: count(expected,
        u(expected)), from: say("cnt.x.fromMoves") },
      { label: say("cnt.x.after"), value: count(after, u(after)),
        from: say("cnt.x.fromMoves") }],
    steps: [...since.map(({ op: _op, ...x }): ExplainStep => x),
      { text: say("cnt.x.counted"), op: "add",
        value: count(counted, u(counted)) },
    { text: say("cnt.x.freeze"), op: "less",
      value: count(view.snap, u(view.snap)) },
    { text: say("cnt.x.variance"), op: "total", value: count(v, u(v)) }] };
}
