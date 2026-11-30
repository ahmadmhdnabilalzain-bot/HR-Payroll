import { fils } from "@payroll/engine";
import {
  count,
  money,
  text,
  type Explanation,
  type ExplainStep,
  type SourceStatus,
} from "../components/explain/types";
import type { Fils, PlanTax } from "./model";
import type { SubsState } from "./model";
import { pct, rateSource, vatOf } from "./vat";
import type { Say } from "./words";
import type { Insight } from "./world";

const m = (n: Fils) => money(fils(BigInt(n)));

const STATUS: Record<string, SourceStatus> = { official: "official",
  secondary: "secondary", convention: "convention" };

/** The VAT on a first cycle: the engine's rate on the date. */
export function vatExplain(id: string, subject: string, net: Fils,
  code: PlanTax, date: string, say: Say): Explanation {
  const t = vatOf(net, code, date);
  const r = rateSource(date);
  return { id: `subs-vat:${id}`, title: say("ex.vatTitle"), subject,
    summary: say("ex.vatSummary"),
    result: { label: say("co.vat"), value: m(t.vat) },
    inputs: [{ label: say("co.net"), value: m(t.net),
      from: say("ex.fromPlan") }, { label: say("ex.rate"),
      value: text(r === null || code !== "SR" ? "0%" : pct(r.bps)),
      from: r === null ? say("ex.fromPack") : r.note || say("ex.fromPack") }],
    rules: r === null ? [] : [{ text: say("ex.rateRule", { rate: pct(r.bps),
      pack: r.pack }), status: STATUS[r.status] ?? "unsourced",
    statusLabel: null, citation: r.note === "" ? null
      : `${r.note}. ${r.url}` }],
    steps: [{ text: say("co.net"), value: m(t.net), op: "add" },
      { text: say("co.vat"), value: m(t.vat), op: "add" },
      { text: say("co.total"), value: m(t.total), op: "total" }],
    notComputed: [say("ex.notSent")], scope: say("ex.scope") };
}

export type TileKind = "mrr" | "arr" | "live" | "paused" | "churn";

/** The working behind an Overview tile. */
export function tileExplain(kind: TileKind, p: SubsState, t: Insight,
  asOf: string, say: Say): Explanation {
  const base = { id: `subs-tile:${kind}`, subject: say("ov.title"),
    notComputed: [say("ex.notSent")], scope: say("ex.scope") };
  const inputs = [{ label: say("ex.asOf"), value: text(asOf),
    from: say("ex.fromClock") }];
  const rule = (k: Parameters<Say>[0]) => [{ text: say(k),
    status: "convention" as const, statusLabel: null,
    citation: say("ex.ownRule") }];
  if (kind === "mrr" || kind === "arr") {
    const annual = kind === "arr";
    const steps: ExplainStep[] = t.lines.map((l) => ({
      text: say("ex.line", { ref: l.ref, name: l.name }),
      value: m(annual ? l.annual : l.monthly), op: "add" }));
    const sum = annual ? t.arr : t.mrr;
    return { ...base, title: say(annual ? "ex.arrTitle" : "ex.mrrTitle"),
      summary: say(annual ? "ex.arrSummary" : "ex.mrrSummary"),
      result: { label: say(annual ? "ov.arr" : "ov.mrr"), value: m(sum) },
      inputs, rules: rule(annual ? "ex.arrRule" : "ex.mrrRule"),
      steps: steps.length === 0 ? [{ text: say("ex.none"), value: m(0),
        op: "total" }] : [...steps, { text: say(annual ? "ov.arr"
        : "ov.mrr"), value: m(sum), op: "total" }] };
  }
  if (kind === "live" || kind === "paused") {
    const rows = kind === "live" ? t.lines.map((l) => `${l.ref} ${l.name}`)
      : p.contracts.filter((c) => c.state === "paused")
        .map((c) => `${c.ref} ${c.party.name}`);
    const n = rows.length;
    const steps: ExplainStep[] = rows.map((r) => ({ text: r,
      value: count(1, "1"), op: "add" }));
    return { ...base, title: say(kind === "live" ? "ex.liveTitle"
      : "ex.pausedTitle"), summary: say(kind === "live" ? "ex.liveSummary"
      : "ex.pausedSummary"), result: { label: say(kind === "live"
      ? "ov.live" : "ov.paused"), value: count(n, String(n)) }, inputs,
    rules: rule("ex.liveRule"), steps: [...steps, { text: say("ex.count"),
      value: count(n, String(n)), op: "total" }] };
  }
  const bp = t.churn;
  return { ...base, title: say("ex.churnTitle"),
    summary: say("ex.churnSummary"), result: { label: say("ov.churn"),
      value: text(bp === null ? "-" : `${(Math.round(bp / 10) / 10)
        .toFixed(1)}%`) },
    inputs: [...inputs, { label: say("ex.atStart"),
      value: count(t.atStart, String(t.atStart)), from: say("ex.fromList") },
    { label: say("ex.lost"), value: count(t.lostInYear,
      String(t.lostInYear)), from: say("ex.fromList") }],
    rules: rule("ex.churnRule"),
    steps: [{ text: say("ex.churnStep", { lost: t.lostInYear,
      start: t.atStart }) }], notComputed: [say("ex.notSent"),
      say("ex.churnNot")] };
}
