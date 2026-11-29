import { audit, defineModule, slice } from "../kernel/define";
import type { Resolver } from "../item/types";
import { viewerOf } from "./ctx";
import { parseDeskItem } from "./define";
import { deskOn } from "./flags";
import {
  DESK_INITIAL,
  type DeskAction,
  type DeskSlice,
  reduceDesk,
} from "./log";
import { deskAudit } from "./audit";
import { pageByPath } from "./pages";

declare module "../demo/state" {
  interface DemoState extends DeskSlice {}
  interface ActionMap { desk: DeskAction }
  interface SectionMap { desk: true }
}
declare module "../item/href" {
  interface ItemKindMap { desk: true }
}

/**
 * The daily-work desk: small modules for the jobs people repeat most,
 * each in its own folder beside this file. This module owns what they
 * share (the section `#/desk`, one append-only log, one item kind, the
 * audit line); an idea is a folder with `module.ts` (its id, sector
 * defaults and nav areas) and `page.ts` (its screen, item page and
 * audit words), and adds nothing here.
 */
export default defineModule({
  id: "desk",
  title: "Daily-work desk",
  sections: ["desk"],
  itemKinds: ["desk"],
  slices: () => [
    slice<DeskAction>({ id: "desk", initial: DESK_INITIAL,
      types: { "desk-log": true, "desk-unlog": true },
      reduce: reduceDesk }),
  ],
  resolvers: () => ({ desk: deskItem }),
  audit: () => [
    audit<DeskAction>({ "desk-log": true, "desk-unlog": true },
      (a, c) => deskAudit(a, c.s, c.make, c.who)),
  ],
});

/**
 * A desk record as an item page (`#/item/desk/<path>.<ref>`). The idea
 * switch and the seat rule are applied here, not left to the page's own
 * `mayView`: a module that is off, a seat that may not open it and a
 * record that does not exist all read as "missing", so a typed link
 * tells a stranger nothing.
 */
const deskItem: Resolver = (c, id) => {
  const ref = parseDeskItem(id);
  if (ref === null) return null;
  const page = pageByPath(ref.path);
  if (page?.item === undefined || !deskOn(page.id)) return null;
  const v = viewerOf(c.d, c.s);
  if (!page.mayOpen(v)) return null;
  return page.item(c, ref.ref, v);
};
