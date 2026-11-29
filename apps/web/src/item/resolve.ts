import { registry } from "../kernel/registry";
import { mayView } from "./access";
import type { ItemKind } from "./href";
import type { Ctx, ItemModel } from "./types";

/**
 * The resolvers, one per item kind. A module registers its own in its
 * `module.ts` (`resolvers: () => ({ okr: okrItem })`); this file never
 * lists them.
 */
const resolverOf = (type: ItemKind) => registry().resolvers()[type]!;

export type Found =
  | { status: "ok"; model: ItemModel }
  | { status: "missing" }
  | { status: "denied" };

/**
 * The one way to read an item: its model, or why there is none. A
 * notification opens the item it is about; where the viewer may not
 * open that, it stays a plain notification.
 */
export function resolveItem(c: Ctx, type: ItemKind, id: string): Found {
  const m = resolverOf(type)(c, id);
  if (m === null) return { status: "missing" };
  return mayView(c, m) ? { status: "ok", model: m }
    : { status: "denied" };
}
