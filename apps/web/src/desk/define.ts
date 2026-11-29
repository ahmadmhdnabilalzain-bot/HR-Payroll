import type { ComponentType } from "react";
import type { Ctx as ItemCtx, ItemModel } from "../item/types";
import type { Viewer } from "./ctx";
import type { DeskEntry } from "./log";

/**
 * What an idea gives the desk, in its own folder's `page.ts`:
 *
 *   src/desk/landing/module.ts   the kernel module (id, sectors, areas)
 *   src/desk/landing/page.ts     definePage({ id, path, View, ... })
 *
 * The router, the item resolver and the audit line find a page by the
 * glob in pages.ts, so adding an idea edits no file outside its own
 * folder (the nav areas it lists are its own: module.ts).
 */
export interface DeskPage {
  /** The kernel module id ("desk-landing"); the flag is read by it. */
  id: string;
  /** The path after `#/desk/`, and the prefix of its item ids. */
  path: string;
  title: string;
  /** Who may open the page at all; each page also cuts its rows. */
  mayOpen(v: Viewer): boolean;
  /** The audit words per entry kind. They name no person, no account
   * and no amount: the trail reaches IT and every item history. */
  verbs: Readonly<Record<string, string>>;
  /** An item page for a record: `#/item/desk/<path>.<ref>`. */
  item?(c: ItemCtx, ref: string, v: Viewer): ItemModel | null;
  /** What the audit line is about, by record. */
  subject?(e: DeskEntry): { kind: string; label: string };
  View: ComponentType<{ rest: string[] }>;
}

export function definePage<const P extends DeskPage>(p: P): P {
  return p;
}

/** `#/item/desk/<path>.<ref>` back into its two parts. */
export function parseDeskItem(id: string): { path: string; ref: string }
  | null {
  const i = id.indexOf(".");
  if (i <= 0 || i === id.length - 1) return null;
  return { path: id.slice(0, i), ref: id.slice(i + 1) };
}

export const deskItemId = (path: string, ref: string): string =>
  `${path}.${ref}`;
