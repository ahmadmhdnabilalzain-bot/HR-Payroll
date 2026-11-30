import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as SALES_AREAS } from "./areas";
import { salesAudit } from "./audit";
import type { SalesSlice } from "./model";
import { SALES_INITIAL } from "./model";
import { reduceSales, SALES_TYPES, type SalesAction } from "./state";
import { salesNotes, salesTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends SalesSlice {}
  interface ActionMap { sales: SalesAction }
  interface SectionMap { sales: true }
}

const TYPES = Object.fromEntries(SALES_TYPES.map((t) => [t, true])) as
  Record<SalesAction["type"], true>;

export default defineModule({
  id: "sales",
  title: "Sales invoicing",
  sections: ["sales"],
  slices: () => [
    slice<SalesAction>({ id: "sales",
      initial: { sales: SALES_INITIAL }, types: TYPES,
      reduce: reduceSales }),
  ],
  areas: () => [{ group: "sales", areas: SALES_AREAS }],
  audit: () => [
    audit<SalesAction>(TYPES, (a, c) => salesAudit(a, c)),
  ],
  notes: () => [
    { id: "sales", place: "main", provide: (d, s) => salesNotes(d, s) },
  ],
  tasks: () => [
    { id: "sales", provide: (d, s) => salesTasks(d, s) },
  ],
});
