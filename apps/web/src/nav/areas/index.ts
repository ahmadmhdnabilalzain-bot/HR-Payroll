import { lazyArray } from "../../kernel/lazy";
import { registry } from "../../kernel/registry";
import type { Area } from "../types";

/**
 * Every area. A module registers its areas in its own `module.ts`
 * (`areas: () => [{ group, areas }]`); this file is never edited to add
 * one. The order of the groups that existed before the registry is kept
 * (kernel/legacy-order.ts); a new group comes after them, by name.
 */
export const ALL_AREAS: readonly Area[] = lazyArray(() =>
  registry().areas());
