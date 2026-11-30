import { CRM_INITIAL, type CrmState } from "../crm/model";
import { world } from "../crm/world";
import type { EffectDef } from "../kernel/define";
import { setCustomerPort, type KnownCustomer } from "../helpdesk/ports";
import type { Adapter } from "./adapter";

/**
 * CRM <-> helpdesk. The helpdesk looks a customer up by e-mail address
 * or by name through its own port (advice only: a ticket keeps the
 * reference and the typed name, nothing more). The port gets no state,
 * so this adapter keeps the last CRM state its effect saw (refreshed
 * after a CRM contact or company is saved and after a ticket is made),
 * and falls back to the CRM seed before any action. It never changes a
 * CRM record. With CRM deleted from a client copy this file goes with
 * it and the helpdesk keeps the typed names.
 */
let last: CrmState = CRM_INITIAL;

const SEE: EffectDef = { id: "crm-helpdesk-see",
  types: ["crm-contact-save", "crm-company-save", "hd-ticket-create",
    "hd-email-in"],
  run(_prev, next) {
    last = next.crm;
    return next;
  } };

function known(): KnownCustomer[] {
  const w = world(last);
  return w.contacts.map((c) => ({ ref: c.id, name: c.name,
    company: w.companies.find((x) => x.id === c.companyId)?.name ?? "" }));
}

export const adapter: Adapter = {
  id: "crm-helpdesk",
  install() {
    setCustomerPort({
      available: () => true,
      byEmail(email) {
        const e = email.trim().toLowerCase();
        if (e === "") return null;
        const c = world(last).contacts.find((x) =>
          x.email.trim().toLowerCase() === e);
        return c === undefined ? null : known().find((k) =>
          k.ref === c.id) ?? null;
      },
      search(text, max) {
        const t = text.trim().toLowerCase();
        return known().filter((k) => k.name.toLowerCase().includes(t) ||
          k.company.toLowerCase().includes(t)).slice(0, max);
      },
    });
  },
  uninstall() { setCustomerPort(null); },
  effects: [SEE],
};
