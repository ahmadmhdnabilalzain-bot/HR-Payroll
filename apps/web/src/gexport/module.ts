import { audit, defineModule, slice } from "../kernel/define";
import { AREAS as GEX_AREAS } from "./areas";
import { gexAudit } from "./audit";
import { GEX_INITIAL, type GexSlice } from "./model";
import { GEX_ACTIONS, reduceGex, type GexAction } from "./state";
import { gexNotes, gexTasks } from "./work";

declare module "../demo/state" {
  interface DemoState extends GexSlice {}
  interface ActionMap { gexport: GexAction }
}

const TYPES = Object.fromEntries(GEX_ACTIONS.map((t) => [t, true])) as
  Record<GexAction["type"], true>;

/**
 * Journal export (LEDGER 24bx): a period's posted journals as a file,
 * the client's account mapping with a second person's sign-off, and the
 * log of what was exported. The page is `#/ledger/export` (the ledger
 * view routes it here); the mapping is in Setup, Accounting. An export
 * never changes the books.
 */
export default defineModule({
  id: "gexport",
  title: "Journal export",
  slices: () => [
    slice<GexAction>({ id: "gexport", initial: GEX_INITIAL, types: TYPES,
      reduce: reduceGex }),
  ],
  areas: () => [{ group: "gexport", areas: GEX_AREAS }],
  audit: () => [audit<GexAction>(TYPES, (a, c) => gexAudit(a, c))],
  notes: () => [
    { id: "gexport", place: "main", provide: (d, s) => gexNotes(d, s) },
  ],
  tasks: () => [
    { id: "gexport", provide: (d, s) => gexTasks(d, s) },
  ],
});
