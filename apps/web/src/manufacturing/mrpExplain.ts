import type { Explanation, ExplainValue } from "../components/explain";
import type { Planned } from "./model";
import type { Mfg } from "./useMfg";
import { goodQty, onHand, partOf, reservedQty, scrapQty } from "./world";

/** The netting behind one planned order, from the part's own figures:
 * what is in hand, held, kept back, already on its way, the lot size
 * and the lead time. Shown in words; the planner's arithmetic is in
 * math/mrp.ts and these are the same inputs. */
export function plannedExplain(st: Mfg, pl: Planned): Explanation {
  const { say, m } = st;
  const part = partOf(m, pl.partId);
  const n = (k: number, unit = ""): ExplainValue => ({ kind: "count",
    n: k, text: `${st.num(k)} ${unit}`.trim() });
  const demand = m.demand.filter((d) => d.partId === pl.partId)
    .reduce((t, d) => t + d.qty, 0);
  const buys = m.openBuys.filter((x) => x.partId === pl.partId)
    .reduce((t, x) => t + x.qty, 0);
  const orders = m.orders.filter((x) => x.partId === pl.partId &&
    x.state !== "done" && x.state !== "cancelled" && x.id !== pl.madeRef)
    .reduce((t, x) => t + x.qty - goodQty(m, x.id) - scrapQty(m, x.id), 0);
  const unit = part === undefined ? "" : st.unitOf(part.unit);
  return { id: `mfg-planned:${pl.id}`, title: say("mrp.x.title"),
    subject: part === undefined ? pl.partId : `${part.code} ` +
      st.nameOf(part),
    summary: say(pl.kind === "make" ? "mrp.x.summaryMake"
      : "mrp.x.summaryBuy", { qty: st.num(pl.qty),
      due: st.day(pl.dueDate) }),
    result: { label: say("mrp.x.result"), value: n(pl.qty, unit) },
    inputs: [
      { label: say("mrp.x.demand"), value: n(demand, unit),
        from: say("mrp.x.fromDemand") },
      { label: say("mrp.x.onHand"), value: n(onHand(m, pl.partId), unit),
        from: say("mrp.x.fromStore") },
      { label: say("mrp.x.held"), value: n(reservedQty(m, pl.partId),
        unit), from: say("mrp.x.fromOrders") },
      { label: say("mrp.x.safety"), value: n(part?.safety ?? 0, unit),
        from: say("mrp.x.fromPart") },
      { label: say("mrp.x.supply"), value: n(buys + orders, unit),
        from: say("mrp.x.fromOpen") },
      { label: say("mrp.x.lot"), value: n(part?.lotSize ?? 1, unit),
        from: say("mrp.x.fromPart") },
      { label: say("mrp.x.lead"), value: n(part?.leadDays ?? 0,
        say("mrp.x.days")), from: say("mrp.x.fromPart") }],
    rules: [{ text: say("mrp.x.rule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      { text: say("mrp.x.s1") }, { text: say("mrp.x.s2") },
      { text: say("mrp.x.s3", { release: st.day(pl.releaseDate) }) },
      ...(pl.late ? [{ text: say("mrp.x.late") }] : [])],
    notComputed: [say("mrp.x.not")], scope: say("mrp.x.scope") };
}
