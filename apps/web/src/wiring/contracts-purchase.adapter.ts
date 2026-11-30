import { NO_PURCHASE, setPurchasePort, type PortHost, type RecordPort }
  from "../contracts/ports";
import { hrefOf } from "../demo/route";
import type { Adapter } from "./adapter";

/**
 * Contracts <-> purchase. A contract links to a purchase order through
 * Contracts' own port: purchase never imports Contracts. The label is
 * the order number; a cancelled order is still found (a contract may
 * name it). Off: no picker, a written order number.
 */
const orders = (h: PortHost) => h.s.purchase.orders;

export const purchasePort: RecordPort = {
  id: "purchase", present: true,
  search(h, text) {
    const t = text.trim().toLowerCase();
    return orders(h).filter((o) => t === "" ||
      o.number.toLowerCase().includes(t)).slice(0, 8)
      .map((o) => ({ id: o.id, label: o.number }));
  },
  label: (h, id) => orders(h).find((o) => o.id === id)?.number ?? null,
  href: (id) => hrefOf("purchase", "orders", id),
};

export const adapter: Adapter = {
  id: "contracts-purchase",
  install() { setPurchasePort(purchasePort); },
  uninstall() { setPurchasePort(NO_PURCHASE); },
  effects: [],
};
