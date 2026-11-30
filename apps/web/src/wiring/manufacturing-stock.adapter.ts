import type { DemoState } from "../demo/state";
import { NO_STOCK, setStockPort } from "../manufacturing/ports";
import { freeQty, world } from "../stock/world";
import type { Adapter } from "./adapter";

/**
 * Manufacturing <-> Stock, read only: a part that carries a stock item
 * code lets the material plan count that item's free stock. Nothing is
 * written to stock and nothing is posted twice: the production
 * journals are Manufacturing's own (WIP, finished goods, variance).
 * Every hold counts, whatever its end day. Off: the plan counts the
 * workshop store only.
 */
export const adapter: Adapter = {
  id: "manufacturing-stock",
  install() {
    setStockPort({ id: "stock", present: true,
      free(host, code) {
        const s = host as DemoState;
        const w = world(s.stock);
        const item = w.items.find((i) => i.code === code);
        return item === undefined ? null
          : freeQty(w, item.id, "0000-01-01");
      } });
  },
  uninstall() { setStockPort(NO_STOCK); },
  effects: [],
};
