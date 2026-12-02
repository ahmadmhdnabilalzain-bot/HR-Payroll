import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as PURCHASE_AREAS } from "./areas";
import { purchaseAudit } from "./audit";
import type { PurchaseSlice } from "./model";
import { PURCHASE_INITIAL } from "./model";
import { PURCHASE_TYPES, reducePurchase, type PurchaseAction } from
  "./state";
import { purchaseHomeTile } from "./homeTile";
import { purchaseNotes, purchaseTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends PurchaseSlice {}
  interface ActionMap { purchase: PurchaseAction }
  interface SectionMap { purchase: true }
}

const TYPES = Object.fromEntries(PURCHASE_TYPES.map((t) => [t, true])) as
  Record<PurchaseAction["type"], true>;

/**
 * Purchase (commercial modules, task 17): requisitions, quotes, orders,
 * goods receipt, three-way match and the hand-over of a matched bill to
 * Payables. A module a client can take or leave. It
 * needs Payables (the supplier master, bills and payments are its);
 * Payables and finance never import it. Stock is an optional port.
 * ON in the master (LEDGER 24dm); a client copy deletes the folder.
 */
export default defineModule({
  id: "purchase",
  title: "Purchase",
  requires: ["payables"],
  sections: ["purchase"],
  slices: () => [
    slice<PurchaseAction>({ id: "purchase",
      initial: { purchase: PURCHASE_INITIAL }, types: TYPES,
      reduce: reducePurchase }),
  ],
  areas: () => [{ group: "purchase", areas: PURCHASE_AREAS }],
  audit: () => [
    audit<PurchaseAction>(TYPES, (a, c) => purchaseAudit(a, c)),
  ],
  notes: () => [
    { id: "purchase", place: "main",
      provide: (d, s) => purchaseNotes(d, s) },
  ],
  tasks: () => [
    { id: "purchase", provide: (d, s) => purchaseTasks(d, s) },
  ],
  tiles: () => [
    { id: "my-purchase", boards: ["manager"], decision: true,
      provide: (d, s, lang) => purchaseHomeTile(d, s, lang) },
  ],
});
