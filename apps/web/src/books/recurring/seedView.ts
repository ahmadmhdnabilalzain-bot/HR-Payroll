import type { DemoState } from "../../demo/state";
import { activeOf } from "../../entities/a-active";
import { accessOf } from "../../entities/access";
import { ALL, MAIN_ENTITY } from "../../entities/types";
import { RECURRING_SEED } from "./seed";

/** The ids of the seeded templates (they belong to the main entity). */
const SEED_IDS: ReadonlySet<string> = new Set(RECURRING_SEED.map((e) =>
  (e as unknown as { template: { id: string } }).template.id));

export const isSeedId = (id: string): boolean => SEED_IDS.has(id);

/**
 * Whether the seeded templates show on the screen in front of the viewer.
 * They belong to the main Zarqan entity, so with Group view on they show
 * under that entity and under "All entities" only. Group view off is the
 * default story, where they show as they always do.
 */
export function seedShownFor(state: DemoState): boolean {
  if (!state.entities.groupView) return true;
  const acc = accessOf(state);
  const at = activeOf(state.entities.active, acc.consolidated, acc.scope);
  return at === MAIN_ENTITY || at === ALL;
}
