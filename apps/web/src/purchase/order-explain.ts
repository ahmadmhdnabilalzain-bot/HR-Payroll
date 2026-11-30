import { fils } from "@payroll/engine";
import type { Explanation, ExplainValue } from
  "../components/explain/types";
import { lineAmountsOf, orderAmounts } from "./derive";
import type { Order } from "./model";
import { qtyText } from "./po-util";
import type { Say } from "./words";

const m = (n: number): ExplainValue => ({ kind: "money",
  fils: fils(BigInt(n)) });

/**
 * The explain drawer of an order's VAT and of its total: each line's
 * figure, the rule, and the sum, all from the engine's maths
 * (derive.ts). The text arrives in the reader's language.
 */
export function orderExplain(o: Order, say: Say, kind: "vat" | "total")
  : Explanation {
  const a = orderAmounts(o);
  const rules = [{ text: say("po.ex.rule"), status: "official" as const,
    statusLabel: null, citation: say("po.ex.cite") }];
  const base = { subject: `${o.number} v${o.version}`, rules,
    notComputed: [say("po.ex.notDone")], scope: say("po.ex.scope") };
  if (kind === "vat") {
    return { ...base, id: `purchase-vat:${o.id}:${o.version}`,
      title: say("po.ex.vatTitle"), summary: say("po.ex.vatSummary"),
      result: { label: say("po.vat"), value: m(a.vat) },
      inputs: o.lines.map((l) => ({ label: l.description,
        value: { kind: "text" as const, text: say("po.ex.code",
          { code: l.taxCode }) }, from: say("po.ex.from") })),
      steps: [...o.lines.map((l) => ({ text: say("po.ex.lineVat",
        { d: l.description, code: l.taxCode }),
      value: m(lineAmountsOf(o, l).vat), op: "add" as const })),
      { text: say("po.vat"), value: m(a.vat), op: "total" as const }] };
  }
  return { ...base, id: `purchase-total:${o.id}:${o.version}`,
    title: say("po.ex.totalTitle"), summary: say("po.ex.totalSummary"),
    result: { label: say("po.gross"), value: m(a.gross) },
    inputs: o.lines.map((l) => ({ label: l.description,
      value: { kind: "text" as const, text: say("po.ex.qty",
        { q: qtyText(l.qtyMilli) }) }, from: say("po.ex.from") })),
    steps: [...o.lines.map((l) => ({ text: say("po.ex.line",
      { d: l.description, q: qtyText(l.qtyMilli) }),
    value: m(lineAmountsOf(o, l).net), op: "add" as const })),
    { text: say("po.vat"), value: m(a.vat), op: "add" as const },
    { text: say("po.gross"), value: m(a.gross), op: "total" as const }] };
}
