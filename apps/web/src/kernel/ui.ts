import type { ComponentType, ReactNode } from "react";
import type { Section } from "../demo/state";
import type { FixMap } from "../item/types";

/**
 * What a module adds to the screens, in `module.ui.tsx` beside its
 * `module.ts`: the views of its sections and the panels of its item
 * fixes. It is a second file so that the logic registry (registry.ts)
 * never loads a component: state, routes and item pages stay free of
 * the screens.
 */
export interface ViewProps {
  /** Path parts after the section (`#/people/emp-001` → ["emp-001"]). */
  rest: string[];
}

export type FixPanels = {
  [K in keyof FixMap]?: (f: FixMap[K]) => ReactNode;
};

export interface UiDef {
  id: string;
  /** A view per section the module owns (`ModuleDef.sections`). */
  views?: () => Partial<Record<Section, ComponentType<ViewProps>>>;
  /** A panel per item fix kind the module owns. */
  fixes?: () => FixPanels;
  /**
   * The page a deep link shows when the route guard (nav/registry.ts
   * `mayOpen`) refuses the seat, per section. A module gives one when its
   * own words say why the seat is refused; a section with none shows the
   * shared "This page is for ..." page.
   */
  refusals?: () => Partial<Record<Section, ComponentType<ViewProps>>>;
}

export function defineUi<const U extends UiDef>(u: U): U {
  return u;
}

const FILES = import.meta.glob<{ default?: UiDef }>("../**/module.ui.tsx",
  { eager: true });

export interface Ui {
  views(): Partial<Record<Section, ComponentType<ViewProps>>>;
  fixes(): Readonly<Record<string, (f: never) => ReactNode>>;
  refusals(): Partial<Record<Section, ComponentType<ViewProps>>>;
}

export function buildUi(defs: readonly UiDef[]): Ui {
  let views: Partial<Record<Section, ComponentType<ViewProps>>> | null =
    null;
  let fixes: Record<string, (f: never) => ReactNode> | null = null;
  let refusals: Partial<Record<Section, ComponentType<ViewProps>>> | null =
    null;
  return {
    refusals() {
      if (refusals === null) {
        refusals = {};
        const from = new Map<string, string>();
        for (const d of defs) {
          for (const [k, v] of Object.entries(d.refusals?.() ?? {})) {
            const was = from.get(k);
            if (was !== undefined) throw new Error(`refusal page "${k}" ` +
              `is registered by both ${was} and ${d.id}`);
            from.set(k, d.id);
            (refusals as Record<string, unknown>)[k] = v;
          }
        }
      }
      return refusals;
    },
    views() {
      if (views === null) {
        views = {};
        const from = new Map<string, string>();
        for (const d of defs) {
          for (const [k, v] of Object.entries(d.views?.() ?? {})) {
            const was = from.get(k);
            if (was !== undefined) throw new Error(`view "${k}" is ` +
              `registered by both ${was} and ${d.id}`);
            from.set(k, d.id);
            (views as Record<string, unknown>)[k] = v;
          }
        }
      }
      return views;
    },
    fixes() {
      if (fixes === null) {
        fixes = {};
        const from = new Map<string, string>();
        for (const d of defs) {
          for (const [k, v] of Object.entries(d.fixes?.() ?? {})) {
            const was = from.get(k);
            if (was !== undefined) throw new Error(`fix panel "${k}" is ` +
              `registered by both ${was} and ${d.id}`);
            from.set(k, d.id);
            fixes[k] = v as (f: never) => ReactNode;
          }
        }
      }
      return fixes;
    },
  };
}

let cached: Ui | null = null;

/** The screens of every module, read on first use. */
export function ui(): Ui {
  cached ??= buildUi(Object.entries(FILES)
    .sort(([a], [b]) => a.localeCompare(b)).map(([path, m]) => {
      if (m.default === undefined) {
        throw new Error(`${path} has no default export (defineUi)`);
      }
      return m.default;
    }));
  return cached;
}
