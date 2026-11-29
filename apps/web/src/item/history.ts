import type { AuditView } from "../reports/types";
import type { Fact, ItemModel } from "./types";

/**
 * The history of an item: the audit trail entries about it, and the
 * dated facts the record itself holds. Nothing is invented: an item
 * nobody has touched shows only the second list, labelled as such.
 */

export interface TrailRow {
  key: string;
  when: string;
  who: string;
  action: string;
  summary: string;
}

/** The ids the trail may know the item by. */
const idsOf = (m: ItemModel): string[] => [m.id, ...(m.keys ?? [])];

/** Does a trail entry belong to this item? */
export function concerns(m: ItemModel, r: AuditView): boolean {
  const ref = r.ref;
  if (ref === undefined) return false;
  if (ref.kind !== "employee" && idsOf(m).includes(ref.id)) return true;
  // A bank detail is filed under the person it is for.
  return m.type === "pay-issue" && ref.type === "pay-issue" &&
    m.personId !== null && ref.personId === m.personId;
}

/** The trail entries about the item, newest first. */
export function trailOf(m: ItemModel, rows: readonly AuditView[])
  : TrailRow[] {
  return rows.filter((r) => concerns(m, r)).sort((a, b) => b.seq - a.seq)
    .map((r) => ({ key: r.id, when: r.when, who: r.who,
      action: r.action, summary: r.summary }));
}

/** Facts with a date, oldest first. */
export const datedFacts = (m: ItemModel): Fact[] =>
  m.facts.filter((f) => f.iso !== undefined).sort((a, b) =>
    (a.iso ?? "").localeCompare(b.iso ?? ""));
