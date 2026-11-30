import type { DemoState } from "../demo/state";
import type { StockPort } from "../purchase/ports";
import { INVENTORY } from "../stock/model";
import { SEED_ITEMS } from "../stock/seed";

/**
 * The item set behind the stock port's `hasItem` (see the adapter).
 * Module-level, grow-only within a run, refreshed by the effects.
 */
let seen = new Set<string>();

/** Refresh the known item ids from a state (called by the effects). */
export function noteItems(s: DemoState): void {
  const items = s.stock?.items;
  if (items === undefined) return;
  for (const i of items) seen.add(i.id);
}

export const forgetItems = (): void => { seen = new Set(); };

const SEEDED: ReadonlySet<string> = new Set(SEED_ITEMS.map((i) => i.id));

export const realStockPort: StockPort = { on: true, account: INVENTORY,
  hasItem: (id) => SEEDED.has(id) || seen.has(id) };
