import { hrefOf } from "../demo/route";

/**
 * The shared item page (`#/item/<type>/<id>`): one page for every
 * thing the product asks someone to look at or act on. Every tile,
 * row, chip, notification and task links here with `itemHref` (or
 * renders `<ItemLink>`), never with a hand-built hash.
 */
export const ITEM_TYPES = [
  "pay-issue", "decision", "expiry", "request", "letter", "task",
  "notification", "gov-letter", "anomaly", "hiring-request", "leave",
  "expense", "overtime", "document",
] as const;

export type ItemType = (typeof ITEM_TYPES)[number];

export function isItemType(x: string | undefined): x is ItemType {
  return x !== undefined && (ITEM_TYPES as readonly string[]).includes(x);
}

/** `#/item/pay-issue/iss-001`. The id is the item's own id in the data. */
export function itemHref(type: ItemType, id: string): string {
  return hrefOf("item", type, id);
}

/** The item a route's rest names, or null when it names none. */
export function itemOf(rest: readonly string[]):
  { type: ItemType; id: string } | null {
  const [type, id] = rest;
  return isItemType(type) && id !== undefined && id !== ""
    ? { type, id } : null;
}
