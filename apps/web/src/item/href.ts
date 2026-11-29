import { hrefOf } from "../demo/route";
import { lazyArray } from "../kernel/lazy";
import { registry } from "../kernel/registry";

/**
 * The item page (`#/item/<type>/<id>`): one page for anything a
 * manager can click (an error, a notice, a decision, an expiry, a
 * request) that says what it is and lets them act. The one link
 * helper is `itemHref(type, id)`; React code uses <ItemLink>.
 */
/**
 * The item kinds. A module adds its own in `module.ts`
 * (`interface ItemKindMap { okr: true }` for the type, `itemKinds` and
 * `resolvers` for the run-time list), so this file never lists them.
 */
export interface ItemKindMap {}
export type ItemKind = keyof ItemKindMap;

export const ITEM_TYPES: readonly ItemKind[] = lazyArray(() =>
  registry().itemKinds() as ItemKind[]);

export function isItemKind(x: string): x is ItemKind {
  return (ITEM_TYPES as readonly string[]).includes(x);
}

/** `#/item/<type>/<id>` (the id is encoded; an empty id is allowed). */
export function itemHref(type: ItemKind, id: string): string {
  return hrefOf("item", type, id);
}

/** Read an item route's path back: `["pay-issue", "x"]` to its parts. */
export function parseItem(rest: readonly string[]):
  { type: ItemKind; id: string } | null {
  const [type, ...id] = rest;
  if (type === undefined || !isItemKind(type)) return null;
  return { type, id: id.join("/") };
}
