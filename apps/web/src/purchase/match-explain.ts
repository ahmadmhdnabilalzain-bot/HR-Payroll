import { fils as toFils, type MatchLineIn, type MatchLineOut,
  type Tolerances } from "@payroll/engine";
import { money, text, type Explanation } from
  "../components/explain/types";
import type { Invoice } from "./model";
import { qtyText } from "./receipt-qty";
import type { Say } from "./words";

/**
 * Why one line of a bill matches, matches within tolerance, or does
 * not: what may be billed (received less billed before), what is
 * billed, the price against the order's, and the company's
 * tolerances. The figure explained is the line's net difference.
 */
export function matchExplain(i: Invoice, description: string,
  inp: MatchLineIn, out: MatchLineOut, t: Tolerances, say: Say)
  : Explanation {
  const m = (n: number) => money(toFils(BigInt(n)));
  const may = Math.max(0, inp.receivedMilli - inp.billedBeforeMilli);
  return {
    id: `purchase:match:${i.id}:${inp.orderLineId}`,
    title: say("inv.exTitle", { what: description }),
    subject: i.supplierRef === "" ? i.number
      : `${i.number}, ${i.supplierRef}`,
    summary: say(`inv.stw.${out.status}`),
    result: { label: say("inv.exResult"), value: m(out.netVarianceFils) },
    inputs: [
      { label: say("inv.received"), value: text(qtyText(inp.receivedMilli)),
        from: say("inv.fromReceipts") },
      { label: say("inv.before"), value: text(qtyText(
        inp.billedBeforeMilli)), from: say("inv.fromBills") },
      { label: say("inv.mayBill"), value: text(qtyText(may)),
        from: say("inv.fromWorked") },
      { label: say("inv.now"), value: text(qtyText(inp.billedMilli)),
        from: say("inv.fromBill") },
      { label: say("inv.orderPrice"), value: m(inp.orderUnit),
        from: say("inv.fromOrder") },
      { label: say("inv.billPrice"), value: m(inp.billedUnit),
        from: say("inv.fromBill") },
    ],
    rules: [{ text: say("inv.exRule", { qty: (t.qtyBp / 100).toFixed(2),
      price: (t.priceBp / 100).toFixed(2) }), status: "convention",
    statusLabel: null, citation: null }, { text: say("inv.exAbs"),
      status: "convention", statusLabel: null, citation: null }],
    steps: [
      { text: say("inv.exBilled"), value: m(out.netBilled), op: "add" },
      { text: say("inv.exAtOrder"), value: m(out.netAtOrder), op: "less" },
      { text: say("inv.exDiff"), value: m(out.netVarianceFils),
        op: "total" },
    ],
    notComputed: [say("inv.exNoVat")],
    scope: say("gr.exScope"),
  };
}
