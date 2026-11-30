import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as STOCK_AREAS } from "./areas";
import { stockAudit } from "./audit";
import type { StockSlice } from "./model";
import { STOCK_INITIAL, type StockState } from "./model";
import { SEED_RES } from "./seed-res";
import { STOCK_TYPES, reduceStock, type StockAction } from "./state";
import { stockNotes, stockTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends StockSlice {}
  interface ActionMap { stock: StockAction }
  interface SectionMap { stock: true }
}

/** The demo's start: the empty slice with the seeded holds (counter
 * after them). Tests that want an empty slice use STOCK_INITIAL. */
const DEMO_STOCK: StockState = { ...STOCK_INITIAL, res: [...SEED_RES],
  next: { ...STOCK_INITIAL.next, res: SEED_RES.length + 1 } };

const TYPES = Object.fromEntries(STOCK_TYPES.map((t) => [t, true])) as
  Record<StockAction["type"], true>;

export default defineModule({
  id: "stock",
  title: "Stock",
  sections: ["stock"],
  slices: () => [
    slice<StockAction>({ id: "stock",
      initial: { stock: DEMO_STOCK }, types: TYPES,
      reduce: reduceStock }),
  ],
  areas: () => [{ group: "stock", areas: STOCK_AREAS }],
  audit: () => [
    audit<StockAction>(TYPES, (a, c) => stockAudit(a, c)),
  ],
  notes: () => [
    { id: "stock", place: "main", provide: (d, s) => stockNotes(d, s) },
  ],
  tasks: () => [
    { id: "stock", provide: (d, s) => stockTasks(d, s) },
  ],
});
