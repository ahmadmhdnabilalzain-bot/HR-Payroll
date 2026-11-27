import type { ItemType } from "../item/link";

/**
 * Next steps taken on an item page (item1): assign, ask, remind,
 * escalate, or a note. Each is work in the app instead of a phone
 * call: it has a person and a due date, and it writes one audit entry
 * (audit-actions.ts) that the item's History shows. Assign and Ask go
 * through seams (item/seams.ts) to the shared task list (bb4) and the
 * messages (bb5) once those land; until then they are kept here.
 */
export type ItemStepKind = "assign" | "ask" | "remind" | "escalate" |
  "note" | "nudge";

export interface ItemStep {
  /** `step-<n>`, made in the reducer. */
  id: string;
  item: { type: ItemType; id: string };
  kind: ItemStepKind;
  /** Who it goes to (null for a note). */
  toId: string | null;
  byId: string;
  /** ISO date; null for a note. */
  due: string | null;
  text: string;
  /** ISO date: the demo's today. */
  on: string;
  /** The employee the item concerns, when one does. */
  personId: string | null;
  /** The item's own words, for the audit line ("Bank details missing"). */
  label: string;
}

export type ItemStepDraft = Omit<ItemStep, "id">;

export interface ItemSlice {
  itemSteps: ItemStep[];
  nextItemStep: number;
}

export type ItemAction =
  | { type: "item-step"; draft: ItemStepDraft }
  | { type: "item-step-undo"; id: string };

export const ITEM_INITIAL: ItemSlice = { itemSteps: [], nextItemStep: 1 };

/** The id the next `item-step` makes, for a toast's undo. */
export const nextItemStepId = (s: ItemSlice): string =>
  `step-${String(s.nextItemStep)}`;

export function reduceItem<S extends ItemSlice>(s: S, a: ItemAction): S {
  switch (a.type) {
    case "item-step": return { ...s, nextItemStep: s.nextItemStep + 1,
      itemSteps: [...s.itemSteps, { ...a.draft, id: nextItemStepId(s) }] };
    case "item-step-undo": {
      const left = s.itemSteps.filter((x) => x.id !== a.id);
      return left.length === s.itemSteps.length ? s
        : { ...s, itemSteps: left };
    }
  }
}

/** The steps on one item, oldest first. */
export const stepsOn = (s: ItemSlice, type: ItemType, id: string):
  ItemStep[] => s.itemSteps.filter((x) => x.item.type === type &&
    x.item.id === id);
