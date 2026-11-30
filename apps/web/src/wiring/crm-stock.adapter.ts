import { setStockPort } from "../crm/ports";
import type { Adapter } from "./adapter";
import { lastSeen } from "./stock-sales.adapter";
import { stockForLine } from "./stock-sales-read";

/**
 * CRM <-> stock (task 27): CRM's quote-line stock advice. The port gets
 * no state, so it reads the last state the stock-sales effect saw
 * (advice only: never a posting, never a reducer's result). Off: no
 * advice at all.
 */
export const adapter: Adapter = {
  id: "crm-stock",
  install() {
    setStockPort({ check(line) {
      const r = stockForLine(lastSeen(), { description: line.description });
      return r === null ? null : { available: r.free };
    } });
  },
  uninstall() { setStockPort(null); },
  effects: [],
};
