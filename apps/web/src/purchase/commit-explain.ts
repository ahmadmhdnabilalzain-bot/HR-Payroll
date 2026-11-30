import { accruedNotBilled, purchaseNet } from "@payroll/engine";
import type { Explanation, ExplainStep } from
  "../components/explain/types";
import type { Order, OrderLine } from "./model";
import type { CommitRow, Figure } from "./commit-rows";
import { money, qtyText, type RepCtx } from "./report-ctx";
import type { WordKey } from "./words";

/**
 * The working behind every commitments figure: what is counted, the
 * rule in words, and the orders (or lines) it is made of. The steps
 * add up to the figure exactly (each line is rounded on its own, as
 * the engine rounds it), so the drawer's sum check holds.
 */

/** One order line's share of a figure, in fils. */
export function lineShare(f: Figure, l: OrderLine,
  received: number, billed: number): number {
  switch (f) {
    case "ordered": return purchaseNet(l.qtyMilli, l.unitFils);
    case "received": return purchaseNet(received, l.unitFils);
    case "billed": return purchaseNet(Math.min(l.qtyMilli, billed),
      l.unitFils);
    case "open": return purchaseNet(Math.max(0, l.qtyMilli - billed),
      l.unitFils);
    case "accrued": return accruedNotBilled([{ orderUnit: l.unitFils,
      receivedMilli: received, billedMilli: billed }]);
  }
}

/** The quantity a line's share is worked out on. */
function lineQty(f: Figure, l: OrderLine, received: number,
  billed: number): number {
  switch (f) {
    case "ordered": return l.qtyMilli;
    case "received": return received;
    case "billed": return Math.min(l.qtyMilli, billed);
    case "open": return Math.max(0, l.qtyMilli - billed);
    case "accrued": return Math.max(0, received - billed);
  }
}

const K = (f: Figure, part: "title" | "rule" | "line"): WordKey =>
  `rep.x.${f}.${part}` as WordKey;

function base(c: RepCtx, f: Figure, id: string, subject: string,
  value: number, steps: ExplainStep[], inputs: Explanation["inputs"])
  : Explanation {
  return {
    id, title: c.say(K(f, "title")), subject,
    summary: c.say(K(f, "rule")),
    result: { label: c.say(K(f, "title")), value: { kind: "money",
      fils: money(value) } },
    inputs,
    rules: [{ text: c.say(K(f, "rule")), status: "convention",
      statusLabel: null, citation: c.say("rep.x.cite") }],
    steps: steps.length === 0 ? [{ text: c.say("rep.x.nothing") }]
      : [...steps, { text: c.say("rep.x.total"), op: "total",
        value: { kind: "money", fils: money(value) } }],
    notComputed: [c.say("rep.x.net")],
    scope: c.say("rep.x.scope", { date: c.day(c.today) }),
  };
}

/** One figure of one order, line by line. */
export function explainOrder(c: RepCtx, row: CommitRow, f: Figure)
  : Explanation {
  const o: Order = row.order;
  const steps: ExplainStep[] = o.lines.map((l) => {
    const got = row.roll.received[l.id] ?? 0;
    const paid = row.roll.billed[l.id] ?? 0;
    return { text: c.say(K(f, "line"), { line: l.description,
      qty: qtyText(lineQty(f, l, got, paid)),
      ordered: qtyText(l.qtyMilli), received: qtyText(got),
      billed: qtyText(paid) }), op: "add",
    value: { kind: "money", fils: money(lineShare(f, l, got, paid)) } };
  });
  return base(c, f, `purchase:commit:${f}:${o.id}`,
    c.say("rep.x.subject", { number: o.number, supplier: row.supplier }),
    row[f], steps, [{ label: o.number, value: { kind: "text",
      text: row.supplier }, from: c.say("rep.x.fromOrder") }]);
}

/** A figure summed over many orders (the total, a group). */
export function explainSum(c: RepCtx, rows: readonly CommitRow[],
  f: Figure, key: string, subject: string): Explanation {
  const steps: ExplainStep[] = rows.map((r) => ({
    text: c.say("rep.x.orderStep", { number: r.order.number,
      supplier: r.supplier }), op: "add",
    value: { kind: "money", fils: money(r[f]) } }));
  const total = rows.reduce((a, r) => a + r[f], 0);
  return base(c, f, `purchase:commit:${f}:${key}`, subject, total, steps,
    rows.map((r) => ({ label: r.order.number, value: { kind: "text",
      text: r.supplier }, from: c.say("rep.x.fromOrder") })));
}
