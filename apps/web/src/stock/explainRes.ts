import type { Explanation, ExplainStep, ExplainRule }
  from "../components/explain";
import type { Item, Reservation } from "./model";
import type { Say } from "./words";

/**
 * "How was this worked out" for held and free units. Each line is a
 * hold that is on file; the working adds up to the figure. Counts
 * only: no amount appears here.
 */
const count = (n: number, say: Say) => ({ kind: "count" as const, n,
  text: say("x.units", { n }) });

const rules = (say: Say): ExplainRule[] => [{ text: say("res.x.rule"),
  status: "convention", statusLabel: null, citation: null }];

const holdStep = (say: Say, h: Reservation): ExplainStep => ({
  text: say("res.x.hold", { id: h.id.toUpperCase(), ref: h.ref }),
  op: "add", value: count(h.qty, say) });

/** Units held at a place: each live hold, added up. */
export function heldExplanation(say: Say, item: Item, place: string,
  holds: readonly Reservation[]): Explanation {
  const n = holds.reduce((t, h) => t + h.qty, 0);
  return { id: `stock-held:${item.id}:${place}`,
    title: say("res.x.heldTitle"), subject: `${item.code} ${item.name}, ` +
      place, summary: say("res.x.heldSummary"),
    result: { label: say("res.x.held"), value: count(n, say) },
    inputs: [], rules: rules(say),
    steps: [...holds.map((h) => holdStep(say, h)), { text:
      say("res.x.held"), op: "total", value: count(n, say) }],
    notComputed: [say("res.x.notComputed")], scope: say("res.x.scope") };
}

/** Free units at a place: on hand, less each live hold. */
export function freeExplanation(say: Say, item: Item, placeLabel: string,
  onHand: number, holds: readonly Reservation[]): Explanation {
  const free = holds.reduce((t, h) => t - h.qty, onHand);
  const less = (h: Reservation): ExplainStep => ({ ...holdStep(say, h),
    op: "less" });
  return { id: `stock-free:${item.id}:${placeLabel}`,
    title: say("res.x.freeTitle"), subject: `${item.code} ${item.name}, ` +
      placeLabel, summary: say("res.x.freeSummary"),
    result: { label: say("res.x.free"), value: count(free, say) },
    inputs: [], rules: rules(say),
    steps: [{ text: say("x.onHand"), op: "add", value: count(onHand, say) },
      ...holds.map(less), { text: say("res.x.free"), op: "total",
        value: count(free, say) }],
    notComputed: [say("res.x.notComputed")], scope: say("res.x.scope") };
}
