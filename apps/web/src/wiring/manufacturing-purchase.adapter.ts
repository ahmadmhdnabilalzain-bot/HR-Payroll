import { reducePurchase } from "../purchase/state";
import type { DemoState } from "../demo/state";
import { setPurchasePort } from "../manufacturing/ports";
import { NO_PURCHASE } from "../manufacturing/ports";
import type { Adapter } from "./adapter";

/**
 * Manufacturing <-> Purchase. The material plan can ask Purchase for a
 * draft requisition (its own sign-off and its own order follow). The
 * port hands back the purchase action for the caller to dispatch; it
 * writes nothing itself. Off: Manufacturing keeps its own list of
 * purchase requests and the plan works the same.
 */
const COST_CENTRE = "CC-110";
const MATERIAL = "6110";

export const adapter: Adapter = {
  id: "manufacturing-purchase",
  install() {
    setPurchasePort({ id: "purchase", present: true,
      requisition(host, lines, title, needBy, by, on) {
        const act = { type: "pur-req-save" as const, by, on,
          req: { id: "", title: title.slice(0, 200),
            costCentre: COST_CENTRE, neededBy: needBy,
            note: "Material plan", lines: lines.map((l) => ({
              description: `${l.name} (${l.code})`, qtyMilli: l.qty * 1000,
              estUnitFils: l.estUnit, account: MATERIAL,
              itemId: null })) } };
        const s = host as DemoState;
        // Purchase may refuse (seat, account): then nothing is raised.
        return reducePurchase(s, act) === s ? null : act;
      } });
  },
  uninstall() { setPurchasePort(NO_PURCHASE); },
  effects: [],
};
