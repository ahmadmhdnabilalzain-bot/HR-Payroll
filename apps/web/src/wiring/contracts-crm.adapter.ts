import { world } from "../crm/world";
import { hrefOf } from "../demo/route";
import { NO_DEALS, setDealPort, type PortHost, type RecordPort }
  from "../contracts/ports";
import type { Adapter } from "./adapter";

/**
 * Contracts <-> CRM. A contract links to a CRM deal (an opportunity)
 * through Contracts' own port: CRM never imports Contracts. The port
 * reads the opportunities of CRM's world (seeded rows and ones made in
 * the demo) and returns plain ids and names. Off: no picker, a written
 * reference.
 */
const opps = (h: PortHost) => world(h.s.crm).opps;

export const dealPort: RecordPort = {
  id: "crm", present: true,
  search(h, text) {
    const t = text.trim().toLowerCase();
    return opps(h).filter((o) => t === "" || o.name.toLowerCase()
      .includes(t)).slice(0, 8).map((o) => ({ id: o.id, label: o.name }));
  },
  label: (h, id) => opps(h).find((o) => o.id === id)?.name ?? null,
  href: (id) => hrefOf("crm", "opportunities", id),
};

export const adapter: Adapter = {
  id: "contracts-crm",
  install() { setDealPort(dealPort); },
  uninstall() { setDealPort(NO_DEALS); },
  effects: [],
};
