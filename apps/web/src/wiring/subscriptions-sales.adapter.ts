import type { Action, DemoState } from "../demo/state";
import type { EffectDef } from "../kernel/define";
import { salesPort, setSalesPort, type SalesPort }
  from "../subscriptions/ports";
import { reduceSubs } from "../subscriptions/state";
import type { Bill, Contract } from "../subscriptions/model";
import { reduceSales } from "../sales/state";
import { totalsOf } from "../sales/vat";
import { world as salesWorld } from "../sales/world";
import type { Adapter } from "./adapter";

/**
 * Subscriptions <-> sales invoicing (contract rule 3). Two halves:
 *
 * 1. The port: what Subscriptions may read of Sales (the customer list
 *    and the state of one invoice), so revenue is deferred only for an
 *    invoice a person has signed off in Sales.
 * 2. The effect: after a billing run or a plan change, every new bill gets
 *    a DRAFT sales invoice (never issued here; two people sign it off in
 *    Sales invoicing). The customer is the contract's Sales customer, the
 *    one with the same name, or a new one. If Sales refuses a step the bill
 *    stays without an invoice and the schedule is not lost.
 */
const port: SalesPort = {
  customers: (s) => salesWorld(s.sales).customers.map((c) =>
    ({ id: c.id, name: c.name, nameAr: c.nameAr })),
  invoice: (s, id) => {
    const i = salesWorld(s.sales).invoices.find((x) => x.id === id);
    if (i === undefined) return null;
    return { number: i.number, issued: i.state === "issued",
      voided: i.void !== null && i.void.creditNo !== "",
      date: i.date, voidDate: i.void?.date ?? "", total: i.total,
      net: totalsOf(i.lines, i.date).net,
      received: i.received };
  },
};

const sales = (s: DemoState, a: Parameters<typeof reduceSales>[1])
  : DemoState => {
  // The user may hold no sales grant: the system does the step.
  const r = reduceSales({ ...s, role: "hr", seatGrants: [],
    readOnly: false }, a);
  return r === s ? s : { ...s, sales: r.sales };
};

const day = (iso: string): string => iso;

const describe = (c: Contract, b: Bill): string =>
  `${c.planName}, ${day(b.from)} to ${day(b.to)}` +
  (b.kind === "change" ? " (change of plan, part period)" : "");

export function draftFor(s: DemoState, c: Contract, b: Bill, by: string,
  on: string): { s: DemoState; invoiceId: string; partyId: string } | null {
  let cur = s;
  const w0 = salesWorld(cur.sales);
  let party = c.party.id !== null && w0.customers.some((x) =>
    x.id === c.party.id) ? c.party.id : null;
  if (party === null) {
    const same = w0.customers.find((x) => x.name.trim().toLowerCase() ===
      c.party.name.trim().toLowerCase());
    if (same !== undefined) party = same.id;
  }
  if (party === null) {
    const id = `cust-${cur.sales.next.customer}`;
    cur = sales(cur, { type: "sal-customer-add", fields: {
      name: c.party.name, nameAr: "", trn: "", terms: 30, contact: "" },
    by, on });
    if (!cur.sales.customers.some((x) => x.id === id)) return null;
    party = id;
  }
  const invId = `inv-${cur.sales.next.invoice}`;
  cur = sales(cur, { type: "sal-inv-save", doc: { id: "", customerId: party,
    date: on, lines: [{ description: describe(c, b), qty: 1,
      unitPrice: b.net, taxCode: c.taxCode }] }, by, on });
  const inv = cur.sales.invoices.find((i) => i.id === invId);
  if (inv === undefined || inv.state !== "draft") return null;
  return { s: cur, invoiceId: invId, partyId: party };
}

export const subscriptionsSalesEffect: EffectDef = {
  id: "subscriptions-sales-drafts",
  types: ["subs-bill-run", "subs-change"],
  run(prev, next, a: Action) {
    if (a.type !== "subs-bill-run" && a.type !== "subs-change") return next;
    // Sales invoicing off (port not installed): no draft, bills keep
    // their schedule with no invoice.
    if (salesPort() === null) return next;
    let s = next;
    for (const b of next.subs.bills) {
      if (b.invoiceId !== null || b.opening || b.net <= 0 ||
        prev.subs.bills.some((x) => x.id === b.id)) continue;
      const c = s.subs.contracts.find((x) => x.id === b.contractId);
      if (c === undefined) continue;
      const r = draftFor(s, c, b, a.by, a.on);
      if (r === null) continue;
      s = reduceSubs(r.s as never, { type: "subs-invoice-link",
        billId: b.id, invoiceId: r.invoiceId, partyId: r.partyId }) as
        DemoState;
    }
    return s;
  },
};

export const adapter: Adapter = {
  id: "subscriptions-sales",
  install: () => setSalesPort(port),
  uninstall: () => setSalesPort(null),
  effects: [subscriptionsSalesEffect],
};
