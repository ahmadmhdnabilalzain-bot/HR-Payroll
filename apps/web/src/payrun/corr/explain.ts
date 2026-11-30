import { fils } from "@payroll/engine";
import {
  money,
  text,
  type ExplainInput,
  type Explanation,
} from "../../components/explain/types";
import { netBy, type Correction, type Effect } from "./model";
import type { Say } from "./words";

/**
 * The working behind one effect of a correction: the person's lines,
 * netted. Money owed to the person is added and money owed back is
 * taken off (the other way round when the net is owed back), so the
 * total is always the amount the effect shows. Only what was typed on
 * the correction goes in; the run is never recomputed.
 */
export function effectExplain(c: Correction, e: Effect, name: string,
  say: Say, line: (kind: string) => string): Explanation {
  const mine = c.lines.filter((l) => l.employee === e.employee &&
    l.onFile === (e.kind === "salary-file"));
  const to = mine.filter((l) => l.dir === "owed-to-person")
    .reduce((n, l) => n + l.fils, 0);
  const back = mine.filter((l) => l.dir === "owed-back")
    .reduce((n, l) => n + l.fils, 0);
  const net = netBy(mine)[0]?.[1] ?? 0;
  const inputs: ExplainInput[] = mine.map((l) => ({
    label: `${line(l.kind)}, ${say(`dir.${l.dir}`)}`,
    value: money(fils(BigInt(l.fils))), from: say("ex.from") }));
  const owedToFirst = net >= 0;
  const first = owedToFirst ? to : back;
  const second = owedToFirst ? back : to;
  return { id: `pay-correction:${c.id}:${e.employee}:${e.kind}`,
    title: say("ex.title"), subject: name, summary: say("ex.summary"),
    result: { label: say("fx.net"),
      value: money(fils(BigInt(Math.abs(net)))) },
    inputs,
    rules: [{ text: say("ex.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: owedToFirst ? say("ex.owedTo") : say("ex.owedBack"),
        value: money(fils(BigInt(first))), op: "add" },
      { text: owedToFirst ? say("ex.owedBack") : say("ex.owedTo"),
        value: money(fils(BigInt(second))), op: "less" },
      { text: say("ex.net"), value: money(fils(BigInt(Math.abs(net)))),
        op: "total" },
      { text: say(`ex.${e.kind}`), value: text(say(`fx.${e.kind}`)) },
    ],
    notComputed: [], scope: say("ex.scope") };
}
