import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import type { SessionRecord } from "../shell/records";
import { mayView, seatOfState } from "./access";
import { sayIn } from "./words";
import { supplierOf, world } from "./world";

/**
 * What was made in Payables during the demo, for the command palette:
 * suppliers, bills and payment batches, each by name or number, never
 * by amount. Only seats that may open Payables get them, and nothing
 * exists until someone adds one, so the palette at the start is
 * unchanged. The palette (shell/records.ts) calls this.
 */
export function payablesRecords(_d: DemoData, s: DemoState):
  SessionRecord[] {
  if (!mayView(seatOfState(s))) return [];
  const say = sayIn("en");
  const w = world(s.payables);
  const p = s.payables;
  const out: SessionRecord[] = [];
  for (const x of p.suppliers) {
    out.push({ id: `record:pay-sup:${x.id}`, label: `Supplier, ${x.name}`,
      hint: say("sup.title"), keywords: `supplier ${x.name} ${x.trn} new`,
      href: hrefOf("payables", "suppliers", x.id) });
  }
  for (const x of p.bills) {
    const sup = supplierOf(w, x.supplierId)?.name ?? "";
    const now = w.bills.find((b) => b.id === x.id)!;
    out.push({ id: `record:pay-bill:${x.id}`,
      label: `Supplier bill ${x.number}, ${sup}`,
      hint: say(`bs.${now.state}`),
      keywords: `supplier bill invoice payable ${x.number} ${sup} new`,
      href: hrefOf("payables", "bills", x.id) });
  }
  for (const x of p.batches) {
    out.push({ id: `record:pay-batch:${x.id}`,
      label: `Supplier payment batch ${x.ref}`,
      hint: say(x.state === "paid" ? "bs.paid" : x.state === "waiting"
        ? "st.waiting" : x.state === "signed-off" ? "st.signedOff"
          : "st.declined"),
      keywords: `supplier payment batch pay ${x.ref} new`,
      href: hrefOf("payables", "payments", x.id) });
  }
  return out;
}
