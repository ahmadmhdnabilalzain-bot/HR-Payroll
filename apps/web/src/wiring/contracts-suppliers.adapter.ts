import { NO_SUPPLIERS, setSuppliersPort, type PortHost, type RecordPort }
  from "../contracts/ports";
import { hrefOf } from "../demo/route";
import { world } from "../payables/world";
import type { Adapter } from "./adapter";

/**
 * Contracts <-> the supplier master. A contract links to a supplier
 * through Contracts' own port: payables never imports Contracts. The
 * master stays in payables (its name, TRN and account are not copied):
 * the port returns only the id and the name. Off: no picker, a written
 * supplier name.
 */
const all = (h: PortHost) => world(h.s.payables).suppliers;

export const suppliersPort: RecordPort = {
  id: "payables", present: true,
  search(h, text) {
    const t = text.trim().toLowerCase();
    return all(h).filter((s) => t === "" ||
      `${s.name} ${s.nameAr}`.toLowerCase().includes(t)).slice(0, 8)
      .map((s) => ({ id: s.id, label: s.name }));
  },
  label: (h, id) => all(h).find((s) => s.id === id)?.name ?? null,
  href: (id) => hrefOf("payables", "suppliers", id),
};

export const adapter: Adapter = {
  id: "contracts-suppliers",
  install() { setSuppliersPort(suppliersPort); },
  uninstall() { setSuppliersPort(NO_SUPPLIERS); },
  effects: [],
};
