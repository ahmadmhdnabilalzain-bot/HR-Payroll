import type { ModuleManifest } from "@payroll/tenant";
import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type {
  HomeNotification,
  HomeTask,
} from "../demo/data/home-types";
import type { Action, DemoState } from "../demo/state";
import type { Tile } from "../home/board/tiles";
import type { Lang } from "../i18n/types";
import type { InboxNote } from "../home/inbox/model";
import type { Resolver } from "../item/types";
import type { Area } from "../nav/types";
import type { SeatHolder } from "../demo/seats";

/**
 * The module kernel (tenant-configuration spec 3.6, build step 8 and
 * 13): a module owns a folder with `module.ts`, and the app finds it
 * with one glob (registry.ts). Adding a module never edits a shared
 * file: state slices, areas, sections, item kinds, audit lines and
 * inbox rows all register here.
 *
 * Every contribution is a function that runs on first use, after every
 * file has loaded, so import cycles between a module and the files it
 * names can never read a binding too early. Ids that other files need
 * at load time (sections, item kinds) are plain data.
 *
 * To add a module, add files in its own folder and touch nothing else:
 *
 *   src/okr/module.ts      defineModule({ id, slices, areas, ... })
 *   src/okr/module.ui.tsx  defineUi({ id, views, fixes })
 *
 * and, for the types, in module.ts:
 *
 *   declare module "../demo/state" {
 *     interface DemoState extends OkrSlice {}      // the state slice
 *     interface ActionMap { okr: OkrAction }       // its actions
 *     interface SectionMap { okr: true }           // a route section
 *   }
 *   declare module "../item/href" {
 *     interface ItemKindMap { okr: true }          // an item kind
 *   }
 *   declare module "../item/types" {
 *     interface FixMap { okr: { kind: "okr"; krId: string } }
 *   }
 *
 * A new data file in `packages/demo-data` is imported by its own path
 * (`@payroll/demo-data/okr`); the barrel is frozen. A clash (the same
 * section, action type, state key, item kind or area id in two modules)
 * throws and names both owners; tests/unit/kernel-registry.test.ts holds
 * the checks and the proof that the set equals the one that came before.
 */

/** One slice of the demo state with its reducer. `types` lists every
 * action type the reducer handles (a missing one is a type error). */
export interface SliceDef {
  /** The slice's name, for tests and the duplicate check. */
  id: string;
  initial: object;
  types: readonly string[];
  reduce(s: DemoState, a: Action): DemoState;
}

export function slice<A extends { type: string }>(d: {
  id: string;
  initial: object;
  types: Readonly<Record<A["type"], true>>;
  reduce: (s: DemoState, a: A) => DemoState;
}): SliceDef {
  return { id: d.id, initial: d.initial, types: Object.keys(d.types),
    reduce: d.reduce as unknown as SliceDef["reduce"] };
}

/** A group of navigation areas (one file of `nav/areas` before). */
export interface AreaGroup {
  /** Unique; also the place in the legacy order (registry.ts). */
  group: string;
  areas: readonly Area[];
}

/** What an audit line needs besides the action. */
export type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

export interface AuditCtx {
  s: DemoState;
  d: DemoData;
  make: Make;
  who: string;
}

export interface AuditDef {
  /** The action types this handler writes a line for. */
  types: readonly string[];
  handle(a: Action, c: AuditCtx): AuditAddition | null;
}

export function audit<A extends { type: string }>(
  types: Readonly<Record<A["type"], true>>,
  handle: (a: A, c: AuditCtx) => AuditAddition | null): AuditDef {
  return { types: Object.keys(types),
    handle: handle as unknown as AuditDef["handle"] };
}

export type NoteRow = HomeNotification & { href: string;
  /** Arabic wording of the title and body (optional). */
  ar?: { title: string; text: string } };
export type TaskRow = HomeTask & { href: string;
  /** Arabic wording of the title and detail (optional). */
  ar?: { title: string; text: string } };

/** Inbox rows. `lead` rows come before the data's own notifications,
 * `main` rows after them, `tail` rows are already complete rows. */
export interface NoteDef {
  id: string;
  place: "lead" | "main";
  provide(d: DemoData, s: DemoState): readonly NoteRow[];
}

/** Rows that are already complete inbox notes (the PRO desk). */
export interface TailNoteDef {
  id: string;
  provide(d: DemoData, s: DemoState): readonly InboxNote[];
}

export interface TaskDef {
  id: string;
  provide(d: DemoData, s: DemoState): readonly TaskRow[];
}

/** A Home board tile a module adds (spec 2.7 rule 3): shown on the
 * boards of the roles it names, only while the module is on. */
export interface TileDef {
  id: string;
  boards: readonly ("hr" | "gm" | "manager")[];
  /** When it returns false the tile is left out (a tile that only
   * exists while something waits). */
  when?(d: DemoData, s: DemoState): boolean;
  /** True when the tile's count is a decision the viewer must make: it
   * then counts in the manager's "waits for your decision" total (Home
   * headline) and in the rail badges, from the same provider. */
  decision?: boolean;
  /** `lang` is the page language, for the tile's own words. */
  provide(d: DemoData, s: DemoState, lang?: Lang): Tile;
}

/**
 * A cross-module step (contract rule 3, task 27): runs after the slice
 * reducer for one of `types` and may change OTHER slices of the state,
 * so two optional modules meet without importing each other's screens.
 * Pure: the same `prev`, `next` and action give the same result, and it
 * must be safe to run twice (it checks what is already there).
 */
export interface EffectDef {
  id: string;
  types: readonly string[];
  run(prev: DemoState, next: DemoState, a: Action): DemoState;
}

/** What a module adds to the app. */
export interface ModuleDef extends ModuleManifest {
  /** Top-level route sections the module owns (`#/okr/...`). */
  sections?: readonly string[];
  /** Item page kinds the module owns (`#/item/okr/...`). */
  itemKinds?: readonly string[];
  slices?: () => readonly SliceDef[];
  areas?: () => readonly AreaGroup[];
  resolvers?: () => Readonly<Record<string, Resolver>>;
  audit?: () => readonly AuditDef[];
  notes?: () => readonly NoteDef[];
  tailNotes?: () => readonly TailNoteDef[];
  tasks?: () => readonly TaskDef[];
  tiles?: () => readonly TileDef[];
  /** Cross-module steps run after a slice reducer (see EffectDef). */
  effects?: () => readonly EffectDef[];
  /** Runs once when the registry builds its slices (before the first
   * render): a wiring module sets its ports here. Idempotent. */
  install?: () => void;
  /** Seat holders this module brings (demo/seats.ts): a module that
   * goes with its folder takes its seats with it. */
  seats?: () => readonly SeatHolder[];
}

export function defineModule<const M extends ModuleDef>(m: M): M {
  return m;
}
