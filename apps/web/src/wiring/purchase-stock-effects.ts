import type { DemoState } from "../demo/state";
import type { EffectDef } from "../kernel/define";
import { enabled } from "../tenant/modules";
import { stockPort } from "../purchase/ports";
import { noteItems } from "./purchase-stock-items";
import { moveReceipts } from "./purchase-stock-moves";
import { raiseReorders } from "./purchase-stock-reorder";

/**
 * The two effects of the purchase <-> stock adapter. Both are pure
 * functions of (prev, next): they read the two slices, never a clock,
 * and check what is already there, so running twice changes nothing.
 * They do nothing unless the stock port is on (adapter installed and
 * the stock module enabled) and the purchase slice is present.
 */
const live = (s: DemoState): boolean => stockPort().on &&
  enabled("purchase") && s.purchase !== undefined &&
  s.stock !== undefined;

/** (a) A goods receipt moves stock; taking it back voids the move. */
export const receiptsEffect: EffectDef = {
  id: "purchase-stock:receipts",
  types: ["pur-gr-receive", "pur-gr-undo"],
  run(prev, next) {
    if (next === prev || !live(next)) return next;
    noteItems(next);
    const r = moveReceipts(prev, next);
    return r.ok ? r.state : prev;
  },
};

/** (b) A movement that leaves an item low raises one requisition. */
export const replenishEffect: EffectDef = {
  id: "purchase-stock:replenish",
  types: ["stk-out", "stk-adjust", "stk-void", "pur-gr-undo"],
  run(prev, next) {
    if (next === prev || !live(next)) return next;
    noteItems(next);
    return raiseReorders(prev, next);
  },
};

