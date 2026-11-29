import { validateManifests } from "@payroll/tenant";
import type { Resolver } from "../item/types";
import type { Area } from "../nav/types";
import type {
  AuditDef,
  ModuleDef,
  NoteDef,
  SliceDef,
  TailNoteDef,
  TaskDef,
} from "./define";
import * as legacy from "./legacy-order";

/**
 * The one place that finds modules: every `module.ts` under `src`. It is
 * written once and never edited when a module is added (no generated
 * index either: a generated file would be a merge conflict magnet).
 * Vite resolves the glob at build time; `buildRegistry` is pure so a
 * test can feed it any set of modules.
 *
 * Each kind of contribution is built on first use and on its own, so a
 * file that needs only the section ids never runs a module's other
 * thunks (this keeps import cycles harmless).
 */
const FILES = import.meta.glob<{ default?: ModuleDef }>("../**/module.ts",
  { eager: true });

/** Items in the legacy order first, the rest after, by key. */
export function ordered<T>(items: readonly T[], first: readonly string[],
  key: (t: T) => string): T[] {
  const at = (t: T): number => {
    const i = first.indexOf(key(t));
    return i < 0 ? first.length : i;
  };
  return [...items].sort((a, b) => at(a) - at(b) ||
    (at(a) < first.length ? 0 : key(a).localeCompare(key(b))));
}

class Dupes {
  private seen = new Map<string, string>();
  constructor(private what: string) {}
  add(key: string, owner: string): void {
    const was = this.seen.get(key);
    if (was !== undefined) throw new Error(`${this.what} "${key}" is ` +
      `registered by both ${was} and ${owner}`);
    this.seen.set(key, owner);
  }
}

export interface Slices {
  list: readonly SliceDef[];
  /** All slices' initial state, merged. */
  initial: Readonly<Record<string, unknown>>;
  /** Action type to the slice that reduces it. */
  reducers: ReadonlyMap<string, SliceDef>;
}

export interface Registry {
  modules: readonly ModuleDef[];
  /** Throws if the manifests or any contribution clash. */
  check(): void;
  sections(): readonly string[];
  itemKinds(): readonly string[];
  slices(): Slices;
  areas(): readonly Area[];
  resolvers(): Readonly<Record<string, Resolver>>;
  audit(): ReadonlyMap<string, AuditDef>;
  notes(): readonly NoteDef[];
  tailNotes(): readonly TailNoteDef[];
  tasks(): readonly TaskDef[];
}

const once = <T>(f: () => T): (() => T) => {
  let v: { v: T } | null = null;
  return () => (v ??= { v: f() }).v;
};

/** Build the registry over these modules. Pure; nothing runs yet. */
export function buildRegistry(mods: readonly ModuleDef[]): Registry {
  const sections = once((): string[] => {
    const d = new Dupes("section");
    return ordered(mods.flatMap((m) => (m.sections ?? []).map((s) => {
      d.add(s, m.id);
      return s;
    })), legacy.SECTIONS, (x) => x);
  });
  const itemKinds = once((): string[] => {
    const d = new Dupes("item kind");
    return ordered(mods.flatMap((m) => (m.itemKinds ?? []).map((k) => {
      d.add(k, m.id);
      return k;
    })), legacy.ITEM_KINDS, (x) => x);
  });
  const slices = once((): Slices => {
    const ids = new Dupes("state slice");
    const types = new Dupes("action type");
    const keys = new Dupes("state key");
    const list: SliceDef[] = [];
    const reducers = new Map<string, SliceDef>();
    const initial: Record<string, unknown> = {};
    for (const m of mods) {
      for (const s of m.slices?.() ?? []) {
        ids.add(s.id, m.id);
        list.push(s);
        for (const t of s.types) { types.add(t, m.id); reducers.set(t, s); }
        for (const [k, v] of Object.entries(s.initial)) {
          keys.add(k, `${m.id}/${s.id}`);
          initial[k] = v;
        }
      }
    }
    return { list, initial, reducers };
  });
  const areas = once((): Area[] => {
    const groups = new Dupes("area group");
    const ids = new Dupes("area id");
    const all = mods.flatMap((m) => (m.areas?.() ?? []).map((g) => {
      groups.add(g.group, m.id);
      for (const a of g.areas) ids.add(a.id, `${m.id}/${g.group}`);
      return g;
    }));
    return ordered(all, legacy.AREA_GROUPS, (g) => g.group)
      .flatMap((g) => g.areas);
  });
  const resolvers = once((): Record<string, Resolver> => {
    const d = new Dupes("resolver");
    const out: Record<string, Resolver> = {};
    for (const m of mods) {
      for (const [k, r] of Object.entries(m.resolvers?.() ?? {})) {
        d.add(k, m.id);
        out[k] = r;
      }
    }
    for (const k of itemKinds()) {
      if (out[k] === undefined) throw new Error(`item kind "${k}" has ` +
        "no resolver");
    }
    for (const k of Object.keys(out)) {
      if (!itemKinds().includes(k)) throw new Error(`resolver "${k}" is ` +
        "not a declared item kind");
    }
    return out;
  });
  const audit = once((): Map<string, AuditDef> => {
    const d = new Dupes("audit action");
    const out = new Map<string, AuditDef>();
    for (const m of mods) {
      for (const a of m.audit?.() ?? []) {
        for (const t of a.types) { d.add(t, m.id); out.set(t, a); }
      }
    }
    return out;
  });
  const notes = once(() => ordered(mods.flatMap((m) => m.notes?.() ?? []),
    legacy.NOTES_MAIN, (n) => n.id));
  const tailNotes = once(() => mods.flatMap((m) => m.tailNotes?.() ?? []));
  const tasks = once(() => ordered(mods.flatMap((m) => m.tasks?.() ?? []),
    legacy.TASKS_MAIN, (t) => t.id));
  const check = (): void => {
    const problems = validateManifests(mods);
    if (problems.length > 0) {
      throw new Error("module registry: " + problems.map((p) =>
        `${p.module}: ${p.message}`).join("; "));
    }
    sections(); itemKinds(); slices(); areas(); resolvers(); audit();
    notes(); tailNotes(); tasks();
  };
  return { modules: mods, check, sections, itemKinds, slices, areas,
    resolvers, audit, notes, tailNotes, tasks };
}

/** The modules found under `src`, in path order. */
export function discoverModules(): ModuleDef[] {
  return Object.entries(FILES).sort(([a], [b]) => a.localeCompare(b))
    .map(([path, m]) => {
      if (m.default === undefined) {
        throw new Error(`${path} has no default export (defineModule)`);
      }
      return m.default;
    });
}

let cached: Registry | null = null;

/** The app's registry. The modules are read on the first call. */
export function registry(): Registry {
  cached ??= buildRegistry(discoverModules());
  return cached;
}
