import { fils as toFils, purchaseNet } from "@payroll/engine";
import { money, text, type Explanation } from
  "../components/explain/types";
import { accountsFor } from "../ledger/accounts";
import { accountName } from "../payables/chart";
import type { Order, PurchaseState, Receipt } from "./model";
import { accrualAccount, type StockPort } from "./ports";
import { ACCRUED } from "./postings";
import { receivedBefore } from "./receipt-derive";
import { qtyText } from "./receipt-qty";
import type { Say } from "./words";

/** "6110: Computer equipment expensed", from the ledger's chart first. */
export function acctLabel(code: string, lang: "en" | "ar"): string {
  const l = [...accountsFor("B"), ...accountsFor("S")]
    .find((x) => x.code === code);
  const name = l === undefined ? accountName(code, lang)
    : lang === "ar" ? l.nameAr : l.name;
  return `${code}: ${name}`;
}

export interface ReceivedLine {
  orderLineId: string;
  description: string;
  orderedMilli: number;
  beforeMilli: number;
  nowMilli: number;
  unitFils: number;
  account: string;
  /** This receipt's value on the line, telescoped (as the journal). */
  value: number;
}

/** Each line of a receipt with what came before and its value. */
export function receivedLines(p: PurchaseState, o: Order, r: Receipt,
  stock: StockPort): ReceivedLine[] {
  const before = receivedBefore(p, r);
  return r.lines.flatMap((rl) => {
    const l = o.lines.find((x) => x.id === rl.orderLineId);
    if (l === undefined) return [];
    const b = before[l.id] ?? 0;
    return [{ orderLineId: l.id, description: l.description,
      orderedMilli: l.qtyMilli, beforeMilli: b, nowMilli: rl.qtyMilli,
      unitFils: l.unitFils, account: accrualAccount(l, stock),
      value: purchaseNet(b + rl.qtyMilli, l.unitFils) -
        purchaseNet(b, l.unitFils) }];
  });
}

export const receivedValue = (ls: readonly ReceivedLine[]): number =>
  ls.reduce((a, l) => a + l.value, 0);

/**
 * Why the value received is this number, and the accrual it makes:
 * each line's quantity at the order price, net of VAT, worked on the
 * running total so rounding never piles up.
 */
export function receiptExplain(r: Receipt, o: Order, supplier: string,
  ls: readonly ReceivedLine[], say: Say, lang: "en" | "ar"): Explanation {
  const total = receivedValue(ls);
  const m = (n: number) => money(toFils(BigInt(n)));
  return {
    id: `purchase:grn:${r.id}`,
    title: say("gr.exTitle", { n: r.number }),
    subject: supplier === "" ? o.number : `${o.number}, ${supplier}`,
    summary: say("gr.exSummary", { acct: acctLabel(ACCRUED, lang) }),
    result: { label: say("gr.exResult"), value: m(total) },
    inputs: ls.map((l) => ({ label: l.description,
      value: text(say("gr.exQty", { now: qtyText(l.nowMilli),
        before: qtyText(l.beforeMilli) })),
      from: say("gr.exFrom", { n: r.number }) })),
    rules: [{ text: say("gr.exRule"), status: "convention",
      statusLabel: null, citation: null }],
    steps: [
      ...ls.map((l) => ({ text: say("gr.exStep", { what: l.description,
        acct: acctLabel(l.account, lang) }), value: m(l.value),
      op: "add" as const })),
      { text: say("gr.exTotal"), value: m(total), op: "total" as const },
    ],
    notComputed: [say("gr.exNoVat")],
    scope: say("gr.exScope"),
  };
}
