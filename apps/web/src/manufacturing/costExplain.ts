import { fils } from "@payroll/engine";
import type { Explanation, ExplainValue } from "../components/explain";
import { variance, type Variance } from "./math/costing";
import type { Order, Unit4 } from "./model";
import type { Mfg } from "./useMfg";
import { actualOf, goodQty, scrapQty, total4 } from "./world";

const money = (n: number): ExplainValue => ({ kind: "money",
  fils: fils(BigInt(n)) });

export interface Costs { good: number; act: Unit4; std: Unit4;
  v: Variance; relieved: number }

/** Actual against the standard of the good units, for any order. */
export function costsOf(st: Mfg, ord: Order): Costs {
  const good = goodQty(st.m, ord.id);
  const act = actualOf(st.m, ord.id);
  const v = variance({ goodQty: good, stdPerUnit: ord.std, actual: act,
    scrapQty: scrapQty(st.m, ord.id) });
  return { good, act, std: ord.std, v, relieved: good * total4(ord.std) };
}

/** The working behind an order's variance: what it cost, less the
 * standard of the good units it made. Adverse is costlier than
 * standard. The steps are one run that adds up to the total. */
export function orderExplain(st: Mfg, ord: Order): Explanation {
  const { say } = st;
  const c = costsOf(st, ord);
  const n = (k: number): ExplainValue => ({ kind: "count", n: k,
    text: st.num(k) });
  const word = c.v.total === 0 ? say("cost.x.even")
    : say(c.v.total > 0 ? "cost.x.adverse" : "cost.x.favourable");
  return { id: `mfg-variance:${ord.id}`, title: say("cost.x.title"),
    subject: ord.number, summary: say("cost.x.summary", { word }),
    result: { label: say("cost.x.total"), value: money(c.v.total) },
    inputs: [{ label: say("cost.x.good"), value: n(c.good),
      from: say("cost.x.fromReceipts") },
    { label: say("cost.x.std"), value: money(total4(ord.std)),
      from: say("cost.x.fromRelease") }],
    rules: [{ text: say("cost.x.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: say("cost.x.material"), value: money(c.act.material),
        op: "add" },
      { text: say("cost.x.labour"), value: money(c.act.labour),
        op: "add" },
      { text: say("cost.x.overhead"), value: money(c.act.overhead),
        op: "add" },
      { text: say("cost.x.sub"), value: money(c.act.subcontract),
        op: "add" },
      { text: say("cost.x.relieved"), value: money(c.relieved),
        op: "less" },
      { text: say("cost.x.total"), value: money(c.v.total), op: "total" }],
    notComputed: [say("cost.x.not")], scope: say("cost.x.scope") };
}
