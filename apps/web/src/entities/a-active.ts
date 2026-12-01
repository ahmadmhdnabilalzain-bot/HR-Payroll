import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { accessOf } from "./access";
import { ENTITIES, entityOf } from "./data";
import { maySee } from "./state";
import { ALL, MAIN_ENTITY, type Bi, type Ccy, type Entity }
  from "./types";

/** One choice of the top bar's entity switcher. */
export interface Choice { id: string; name: Bi; ccy: Ccy | null }

/** The switcher is shown only with Group view on and a seat that may
 * look; otherwise the bar is exactly what it was. */
export const switcherShown = (groupView: boolean, see: boolean): boolean =>
  groupView && see;

/** The entities a seat may pick: each entity, and "All entities" only
 * for a seat that may open the consolidated view. */
export function choicesFor(consolidated: boolean,
  scope: string | null = null): Choice[] {
  const each = ENTITIES.map((e): Choice =>
    ({ id: e.id, name: e.name, ccy: e.baseCcy }));
  if (scope !== null) return each.filter((c) => c.id === scope);
  return consolidated ? [...each,
    { id: ALL, name: { en: "All entities", ar: "كل الكيانات" },
      ccy: null }] : each;
}

/** The entity id in force: a seat that may not see "All entities"
 * (or a stale id) falls back to the bank. */
export function activeOf(active: string, consolidated: boolean,
  scope: string | null = null): string {
  if (scope !== null) return scope;
  if (active === ALL) return consolidated ? ALL : MAIN_ENTITY;
  return entityOf(active) === undefined ? MAIN_ENTITY : active;
}

export interface ActiveEntity {
  /** Group view is on and this seat may look. */
  on: boolean;
  /** An entity id or "all". */
  id: string;
  all: boolean;
  entity: Entity | null;
  /** The name in the page's language ("All entities" for all). */
  label: string;
}

/** The active entity, for any screen that wants to show it as a chip.
 * With Group view off it says `on: false` and the bank. */
export function useActiveEntity(): ActiveEntity {
  const { state } = useDemo();
  const { lang } = useLocale();
  const on = switcherShown(state.entities.groupView, maySee(state));
  const acc = accessOf(state);
  const id = on ? activeOf(state.entities.active, acc.consolidated,
    acc.scope) : MAIN_ENTITY;
  const entity = id === ALL ? null : entityOf(id) ?? null;
  const label = entity === null ? lang === "ar" ? "كل الكيانات"
    : "All entities" : entity.name[lang];
  return { on, id, all: id === ALL, entity, label };
}
