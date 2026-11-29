import { hrefOf } from "../demo/route";

/**
 * The item page (`#/item/<type>/<id>`): one page for anything a
 * manager can click (an error, a notice, a decision, an expiry, a
 * request) that says what it is and lets them act. The one link
 * helper is `itemHref(type, id)`; React code uses <ItemLink>.
 */
export const ITEM_TYPES = ["pay-issue", "decision", "expiry", "request",
  "letter", "task", "notification", "gov-letter", "anomaly",
  "hiring-request", "leave", "expense", "overtime", "document",
  "shift-gap", "shift-warning", "shift-claim", "shift-swap", "vehicle",
  "fine", "fleet-reminder", "rec-requisition", "rec-candidate",
  "rec-interview", "rec-offer", "rec-reminder", "okr", "clock-alert",
  "gov"] as
  const;

export type ItemKind = (typeof ITEM_TYPES)[number];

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
