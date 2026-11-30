import { fils } from "@payroll/engine";
import type { Explanation, ExplainValue } from "../components/explain/types";
import { count, money as moneyOf, text } from "../components/explain/types";
import { liveLines } from "./math/bom";
import type { BomDef } from "./math/bom";
import { routingCost } from "./math/routing";
import { oeeOf } from "./math/oee";
import type { MfgState, OeeLog, Part, Routing } from "./model";
import type { Say } from "./words";
import { activeBom, centreOf, partOf, standards, total4 } from "./world";

const money = (n: number): ExplainValue => moneyOf(fils(BigInt(n)));

type Name = (p: Pick<Part, "name" | "nameAr">) => string;

/** Standard cost of one unit of a part, line by line. The steps add up
 * to the total (the explain panel's sum check holds it). */
export function stdExplain(say: Say, m: MfgState, p: Part, name: Name)
  : Explanation {
  const std = standards(m).get(p.id) ?? { material: p.stdCost, labour: 0,
    overhead: 0, subcontract: 0 };
  const b = activeBom(m, p.id);
  const inputs = b === null ? [] : liveLines(b as BomDef, {}).map((l) => {
    const c = partOf(m, l.partId);
    const u = standards(m).get(l.partId);
    return { label: `${c?.code ?? l.partId} x ${l.qty}`,
      value: money(u === undefined ? 0 : total4(u)),
      from: say("x.unitStd") };
  });
  const v = (n: number): ExplainValue => money(n);
  return { id: `mfg-std:${p.id}`, title: say("x.std.title"),
    subject: `${p.code} ${name(p)}`, summary: say("x.std.summary"),
    result: { label: say("x.std.total"), value: v(total4(std)) },
    inputs, rules: [{ text: say("x.std.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [{ text: say("x.std.material"), value: v(std.material),
      op: "add" }, { text: say("x.std.labour"), value: v(std.labour),
      op: "add" }, { text: say("x.std.overhead"), value: v(std.overhead),
      op: "add" }, { text: say("x.std.sub"), value: v(std.subcontract),
      op: "add" }, { text: say("x.std.total"), value: v(total4(std)),
      op: "total" }],
    notComputed: [say("x.std.not")], scope: say("x.scope") };
}

/** A routing's cost for one standard lot. */
export function routingExplain(say: Say, m: MfgState, r: Routing, p: Part,
  name: Name): Explanation {
  const lot = Math.max(1, p.lotSize);
  const c = routingCost(r.ops, lot, (id) => {
    const w = centreOf(m, id);
    return { labourPerHour: w?.labourPerHour ?? 0,
      overheadPerHour: w?.overheadPerHour ?? 0 };
  });
  const all = c.labour + c.overhead + c.subcontract;
  return { id: `mfg-routing:${r.id}`, title: say("x.rt.title"),
    subject: `${p.code} ${name(p)}`,
    summary: say("x.rt.summary", { lot }),
    result: { label: say("x.rt.total"), value: money(all) },
    inputs: [{ label: say("x.rt.minutes"), value: count(c.minutes,
      say("x.rt.min", { n: c.minutes })), from: say("x.rt.from") }],
    rules: [{ text: say("x.rt.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [{ text: say("x.std.labour"), value: money(c.labour),
      op: "add" }, { text: say("x.std.overhead"),
      value: money(c.overhead), op: "add" }, { text: say("x.std.sub"),
      value: money(c.subcontract), op: "add" },
    { text: say("x.rt.total"), value: money(all), op: "total" }],
    notComputed: [say("x.rt.not")], scope: say("x.scope") };
}

/** OEE of one work centre: three shares and their product. */
export function oeeExplain(say: Say, name: string, logs: OeeLog[],
  pct: (bp: number) => string): Explanation {
  const o = oeeOf(logs);
  return { id: `mfg-oee:${name}`, title: say("x.oee.title"),
    subject: name, summary: say("x.oee.summary"),
    result: { label: say("x.oee.oee"), value: text(pct(o.oee)) },
    inputs: [{ label: say("x.oee.shifts"), value: count(logs.length,
      say("x.oee.n", { n: logs.length })), from: say("x.oee.from") }],
    rules: [{ text: say("x.oee.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [{ text: say("x.oee.avail"), value: text(pct(o.availability)) },
      { text: say("x.oee.perf"), value: text(pct(o.performance)) },
      { text: say("x.oee.qual"), value: text(pct(o.quality)) },
      { text: say("x.oee.oee"), value: text(pct(o.oee)) }],
    notComputed: [say("x.oee.not")], scope: say("x.scope") };
}
