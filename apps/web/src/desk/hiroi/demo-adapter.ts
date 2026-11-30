import type { SalesState } from "../../sales/model";
import { totalsOf } from "../../sales/vat";
import { world } from "../../sales/world";
import type { RevenuePort } from "./port";

/**
 * The demo adapter: the company's issued sales invoices in the period,
 * net of VAT, from this app's own sales module. It carries no
 * department split (the invoices have none) and no person: it returns
 * one company row. A real connector replaces it; the screen labels
 * this one as a demo adapter.
 */
export function demoRevenue(sales: SalesState, asOf: string,
  on = true): RevenuePort {
  return {
    read(q) {
      const adapter = { id: "demo-sales-invoices", demo: true, asOf };
      if (!on) return { adapter, rows: [] };
      const net = world(sales).invoices.filter((i) =>
        i.state === "issued" && i.void === null && i.date >= q.from &&
        i.date <= q.to)
        .reduce((n, i) => n + totalsOf(i.lines, i.date).net, 0);
      return { adapter, rows: [{ scope: "company", departmentId: null,
        fils: BigInt(net), basis: "Issued sales invoices in the " +
          "period, net of VAT, from this app's own sales module" }] };
    },
  };
}
