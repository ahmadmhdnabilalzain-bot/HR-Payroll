import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as STOCK_AREAS } from "./areas";
import { stockAudit } from "./audit";
import type { StockSlice } from "./model";
import { STOCK_INITIAL } from "./model";
import { STOCK_TYPES, reduceStock, type StockAction } from "./state";
import { stockNotes, stockTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends StockSlice {}
  interface ActionMap { stock: StockAction }
  interface SectionMap { stock: true }
}

const TYPES = Object.fromEntries(STOCK_TYPES.map((t) => [t, true])) as
  Record<StockAction["type"], true>;

export default defineModule({
  id: "stock",
  title: "Stock",
  sections: ["stock"],
  slices: () => [
    slice<StockAction>({ id: "stock",
      initial: { stock: STOCK_INITIAL }, types: TYPES,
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
