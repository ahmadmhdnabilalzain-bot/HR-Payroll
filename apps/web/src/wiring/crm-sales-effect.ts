import type { DemoState, Action } from "../demo/state";
import type { CrmAction } from "../crm/actions";
import { salesPort, setSalesPort } from "../crm/ports";
import { reduceCrm } from "../crm/state";
import { resolveTemplate } from "../crm/templates";
import { companyOf, oppOf, quoteTotal, world as crmWorld } from "../crm/world";
import type { EffectDef } from "../kernel/define";
import type { Customer } from "../sales/model";
import { reduceSales, type SalesAction } from "../sales/state";
import { totalsOf } from "../sales/vat";
import { world as salesWorld } from "../sales/world";
import { isInvMark } from "./crm-sales-port";

/**
 * Turns the markers the real port handed CRM into real sales records,
 * in the same dispatch (task 27). Idempotent: once a quote holds real
 * ids it is skipped. If sales refuses anything or the totals differ,
 * sales is left untouched and CRM keeps its own customer and draft
 * (its fallback, run again with the port off).
 */
type Line = { description: string; qty: number; unitPrice: number;
  taxCode: "SR" | "ZR" };

const sales = (s: DemoState, a: SalesAction): DemoState => {
  // The CRM user may hold no sales grant: the system does the step.
  const r = reduceSales({ ...s, role: "hr", seatGrants: [],
    readOnly: false }, a);
  return r === s ? s : { ...s, sales: r.sales };
};

function fallback(prev: DemoState, next: DemoState, a: Action): DemoState {
  const keep = salesPort();
  setSalesPort(null);
  try {
    return { ...next, crm: reduceCrm(prev, a as CrmAction).crm };
  } finally { setSalesPort(keep); }
}

export const crmSalesEffect: EffectDef = {
  id: "crm-sales-convert",
  types: ["crm-quote-convert"],
  run(prev, next, a) {
    if (a.type !== "crm-quote-convert") return next;
    const q = next.crm.quotes.find((x) => x.id === a.id);
    if (q === undefined || q.state !== "converted" ||
      !isInvMark(q.invoiceDraftId)) return next;
    const tpl = resolveTemplate(next.crm);
    const t = quoteTotal(q, tpl);
    const taxCode = tpl.quote.vatPercent === 0 ? "ZR" : "SR";
    const lines: Line[] = q.current.lines.map((l, k) => ({
      description: l.description, qty: 1,
      unitPrice: t.lines[k]?.net ?? 0, taxCode }));
    if (lines.length === 0 || lines.some((l) => l.unitPrice <= 0)) {
      return fallback(prev, next, a);
    }
    const w = crmWorld(next.crm);
    const opp = oppOf(w, q.oppId);
    const co = companyOf(w, q.companyId ?? opp?.companyId ?? null);
    let s: DemoState = next;
    const known = salesWorld(s.sales).customers
      .find((c) => c.id === q.customerId);
    let custId = known?.id ?? "";
    if (custId === "") {
      const trn = co?.trn ?? "";
      const same: Customer | undefined = trn === "" ? undefined :
        salesWorld(s.sales).customers.find((c) => c.trn === trn);
      if (same !== undefined) custId = same.id;
      else {
        const id = `cust-${s.sales.next.customer}`;
        s = sales(s, { type: "sal-customer-add", fields: {
          name: co?.name ?? opp?.name ?? q.ref, nameAr: co?.nameAr ?? "",
          trn, terms: 30, contact: "" }, by: a.by, on: a.on });
        if (!s.sales.customers.some((c) => c.id === id)) {
          return fallback(prev, next, a);
        }
        custId = id;
      }
    }
    const invId = `inv-${s.sales.next.invoice}`;
    s = sales(s, { type: "sal-inv-save", doc: { id: "", customerId: custId,
      date: a.on, lines }, by: a.by, on: a.on });
    const inv = s.sales.invoices.find((i) => i.id === invId);
    if (inv === undefined || inv.state !== "draft" ||
      totalsOf(inv.lines, inv.date).total !== t.total) {
      return fallback(prev, next, a);
    }
    const old = q.customerId;
    return { ...s, crm: { ...s.crm,
      quotes: s.crm.quotes.map((x) => x.id !== q.id ? x : { ...x,
        customerId: custId, invoiceDraftId: invId }),
      companies: s.crm.companies.map((c) => c.id === co?.id &&
        c.customerId === old ? { ...c, customerId: custId } : c) } };
  },
};

