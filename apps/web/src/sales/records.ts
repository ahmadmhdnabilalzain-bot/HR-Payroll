import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import type { SessionRecord } from "../shell/records";
import { mayView, seatOfState } from "./access";
import { sayIn } from "./words";
import { customerOf, world } from "./world";

/**
 * What was made in Sales during the demo, for the command palette:
 * customers and invoices, by name or number, never by amount. Only
 * seats that may open Sales get them, and nothing exists until someone
 * adds one, so the palette at the start is unchanged.
 */
export function salesRecords(_d: DemoData, s: DemoState): SessionRecord[] {
  if (!mayView(seatOfState(s))) return [];
  const say = sayIn("en");
  const w = world(s.sales);
  const out: SessionRecord[] = [];
  for (const x of s.sales.customers) {
    out.push({ id: `record:sal-cust:${x.id}`, label: `Customer, ${x.name}`,
      hint: say("cus.title"), keywords: `customer client ${x.name} new`,
      href: hrefOf("sales", "customers", x.id) });
  }
  for (const x of s.sales.invoices) {
    const now = w.invoices.find((i) => i.id === x.id)!;
    const name = customerOf(w, x.customerId)?.name ?? "";
    const no = now.number === "" ? say("inv.noNumber") : now.number;
    out.push({ id: `record:sal-inv:${x.id}`,
      label: `Sales invoice ${no}, ${name}`, hint: say(`is.${now.shown}`),
      keywords: `sales invoice ${now.number} ${name} new`,
      href: hrefOf("sales", "invoices", x.id) });
  }
  return out;
}
