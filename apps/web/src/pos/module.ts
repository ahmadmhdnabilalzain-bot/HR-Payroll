import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as POS_AREAS } from "./areas";
import { posAudit } from "./audit";
import type { PosSlice } from "./model";
import { POS_INITIAL } from "./model";
import { POS_TYPES, reducePos, type PosAction } from "./state";

declare module "../demo/state" {
  interface DemoState extends PosSlice {}
  interface ActionMap { pos: PosAction }
  interface SectionMap { pos: true }
}

const TYPES = Object.fromEntries(POS_TYPES.map((t) => [t, true])) as
  Record<PosAction["type"], true>;

/**
 * Point of sale (catalogue gap CRM-07). No notes and no tasks: nothing
 * here joins the inbox or the "Waiting for a decision" count. It reaches
 * stock only through ports.ts (the adapter is wiring/pos-stock.adapter.ts)
 * and posts to the books only through postings.ts, one journal per
 * closed shift.
 */
export default defineModule({
  id: "pos",
  title: "Point of sale",
  sections: ["pos"],
  slices: () => [
    slice<PosAction>({ id: "pos", initial: { pos: POS_INITIAL },
      types: TYPES, reduce: reducePos }),
  ],
  areas: () => [{ group: "pos", areas: POS_AREAS }],
  audit: () => [
    audit<PosAction>(TYPES, (a, c) => posAudit(a, c)),
  ],
});
