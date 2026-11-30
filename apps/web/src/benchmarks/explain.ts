import {
  count,
  money,
  text,
  type ExplainInput,
  type Explanation,
} from "../components/explain";
import type { WfPerson } from "../demo/data/intel-workforce-types";
import type { EquityRow } from "../intel/workforce/equity";
import { pctText, ratioText, type Place } from "./compa";
import type { GapPair, GapResult } from "./gap";

/**
 * The explain-why drawers of the module: plain data for the shared
 * panel, in the reader's language (`say` is the module's words). Every
 * figure says what went in, which rule it used and that the rule is
 * this product's own convention, and what it leaves out. Nothing is
 * claimed as market data: the bands are the client's own.
 */
type Say = (key: string, v?: Record<string, string | number>) => string;

const rule = (say: Say, key: string) => ({ text: say(key),
  status: "convention" as const, statusLabel: null, citation: null });

function inputs(p: WfPerson, pl: Place, say: Say,
  day: (iso: string) => string): ExplainInput[] {
  const from = say("x.from", { source: pl.band.source,
    date: day(pl.band.date) });
  return [
    { label: say("x.basic"), value: money(p.basicMonthly),
      from: say("x.record") },
    { label: say("x.min"), value: money(pl.band.min), from },
    { label: say("x.mid"), value: money(pl.band.mid), from },
    { label: say("x.max"), value: money(pl.band.max), from },
  ];
}

export function explainPlace(p: WfPerson, pl: Place, kind: "compa" |
  "position", say: Say, day: (iso: string) => string): Explanation {
  const compa = kind === "compa";
  const result = compa ? ratioText(pl.compa) : pctText(pl.position);
  return { id: `bm:${kind}:${p.id}`,
    title: say(compa ? "x.compaTitle" : "x.posTitle"), subject: p.name,
    summary: say(compa ? "x.compaSum" : "x.posSum",
      { value: result, where: say(`where.${pl.where}`) }),
    result: { label: say(compa ? "col.compa" : "col.position"),
      value: text(result) },
    inputs: inputs(p, pl, say, day),
    rules: [rule(say, compa ? "x.compaRule" : "x.posRule")],
    steps: [{ text: say(compa ? "x.compaStep" : "x.posStep"),
      value: text(result) }, { text: say(`where.${pl.where}.long`) }],
    notComputed: [say("x.notMarket"), say("x.notBasic")],
    scope: say("x.scope") };
}

const gap = (say: Say, r: EquityRow): string => r.suppressed
  ? say("gap.hidden") : r.adjustedBps === null ? say("gap.cannot")
    : say("gap.points", { n: signed(r.adjustedBps) });

/** Basis points of the midpoint as signed points, one decimal. */
export function signed(bps: number): string {
  const v = Math.abs(bps) / 100;
  return `${bps < 0 ? "−" : bps > 0 ? "+" : ""}${v.toFixed(1)}`;
}

export function explainGap(pair: GapPair, g: GapResult, say: Say)
  : Explanation {
  const r = pair.survey;
  return { id: `bm:gap:${pair.id}`,
    title: say("x.gapTitle"), subject: say(`grp.${pair.id}`),
    summary: say("x.gapSum", { survey: gap(say, r),
      ladder: gap(say, pair.ladder) }),
    result: { label: say("col.surveyGap"),
      value: text(gap(say, r)) },
    inputs: [
      { label: say("x.people"), value: count(g.matched,
        say("x.peopleOf", { n: g.matched, all: g.total })),
      from: say("x.matchRule") },
      { label: say("x.controls"), value: text(r.covariates.join(", ")),
        from: say("x.fromAnalysis") }],
    rules: [rule(say, "x.gapRule1"), rule(say, "x.gapRule2")],
    steps: [{ text: say("x.gapStep1") }, { text: say("x.gapStep2") },
      { text: say("x.gapStep3"), value: text(gap(say, r)) }],
    notComputed: [say("x.notVerdict"), say("x.notMarket")],
    scope: say("x.scope") };
}
