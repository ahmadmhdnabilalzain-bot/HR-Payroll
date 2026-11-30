import { fils } from "@payroll/engine";
import { FEED_PERIOD } from "../../bankfeed/model";
import { agedItems } from "../../sales/aging";
import { world } from "../../sales/world";
import type { DeskCtx } from "../ctx";
import type { PortAdapterInfo } from "../port";
import type { BalancePort, ReceivablesPort } from "./port";

const info = (id: string, asOf: string): PortAdapterInfo =>
  ({ id, demo: true, asOf });

/**
 * DEMO ADAPTER. The balance is the last balance on the app's own
 * demo bank statement on or before the demo's today (the same
 * statement the bank feed and the reconciliation hold). It is sample
 * data, not a live bank connection.
 */
export function demoBalance(c: DeskCtx): BalancePort {
  return { read: () => {
    const st = c.d.recon.statement(FEED_PERIOD);
    const lines = st.lines.filter((l) => l.date <= c.asOf);
    const last = lines.at(-1);
    return { adapter: info("demo-balance", c.asOf),
      balance: last === undefined ? st.opening : last.balance,
      asOf: last === undefined ? st.from : last.date };
  } };
}

/**
 * DEMO ADAPTER. The receivables are the app's own sales invoices that
 * are issued and not yet paid, each due on its due day (the invoice
 * date plus the customer's terms). It reads document numbers, due
 * days and amounts only.
 */
export function demoReceivables(c: DeskCtx): ReceivablesPort {
  return { read: () => ({ adapter: info("demo-receivables", c.asOf),
    items: agedItems(world(c.s.sales), c.asOf)
      .filter((x) => x.invoice.dueDate !== "")
      .map((x) => ({ id: x.invoice.number, due: x.invoice.dueDate,
        amount: fils(BigInt(x.owed)) }))
      .sort((a, b) => a.due.localeCompare(b.due) ||
        a.id.localeCompare(b.id)) }) };
}
