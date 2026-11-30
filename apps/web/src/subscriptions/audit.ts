import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "../demo/audit-state";
import type { SubsAction } from "./state";
import { contractOf } from "./world";

type Subject = AuditAddition["subject"];

/**
 * The audit line for each step in Subscriptions: who did what to which
 * contract. It names the contract's own reference and customer, never an
 * amount. Called with the state from before the step, so a number about
 * to be given is read as the next one.
 */
export function subsAudit(a: SubsAction, c: AuditCtx)
  : AuditAddition | null {
  const p = c.s.subs;
  const { make, who } = c;
  const sub = (id: string): Subject => {
    const x = contractOf(p, id);
    return { kind: "subscription", id,
      label: x === undefined ? "A contract" : `${x.ref}, ${x.party.name}` };
  };
  const ref = (id: string): string => contractOf(p, id)?.ref ?? "a contract";
  switch (a.type) {
    case "subs-contract-add": return make("subscriptions.contract-added",
      "pay", { kind: "subscription", id: `sub-${p.next.contract}`,
        label: a.f.party.name },
      `${who} started a subscription contract for ${a.f.party.name}.`);
    case "subs-bill-run": return make("subscriptions.billing-run", "pay",
      { kind: "subscription", id: "billing",
        label: "Subscription billing" },
      `${who} ran billing for cycles due up to ${a.through}. Draft ` +
      "invoices wait in Sales invoicing for sign-off.");
    case "subs-pause": return make("subscriptions.paused", "pay",
      sub(a.id), `${who} paused ${ref(a.id)} from ${a.date}.`);
    case "subs-resume": return make("subscriptions.resumed", "pay",
      sub(a.id), `${who} resumed ${ref(a.id)} on ${a.date}.`);
    case "subs-cancel": return make("subscriptions.cancelled", "pay",
      sub(a.id), `${who} cancelled ${ref(a.id)} from ${a.date}.`);
    case "subs-change": return make("subscriptions.plan-changed", "pay",
      sub(a.id), `${who} changed the plan of ${ref(a.id)} from ${a.date}.`);
    case "subs-renew": return make("subscriptions.renewed", "pay",
      sub(a.id), `${who} renewed ${ref(a.id)} for ${a.termMonths} months.`);
    case "subs-recognise": return make("subscriptions.recognised", "pay",
      { kind: "subscription", id: "revenue",
        label: "Subscription revenue" },
      `${who} booked subscription revenue earned up to ${a.through}.`);
    case "subs-recognise-undo": return make("subscriptions.recognise-undone",
      "pay", { kind: "subscription", id: "revenue",
        label: "Subscription revenue" },
      `${who} took back revenue run ${a.run}.`);
    case "subs-plan-add": return make("subscriptions.plan-added", "pay",
      { kind: "subscription", id: "plan", label: a.f.name },
      `${who} added the plan ${a.f.name}.`);
    case "subs-invoice-link": return null;
  }
}
