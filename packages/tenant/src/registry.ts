import type { z } from "zod";
import {
  WORD_KEYS,
  type SectorProfile,
  type TenantConfig,
} from "./config";

/**
 * The module manifest (spec 3.6): what a module says about itself to the
 * tenant configuration. Hosts add their own contributions (the web app
 * adds its state, routes and screens in `apps/web/src/kernel`).
 */
export interface ModuleManifest {
  id: string;
  title?: string;
  /** Modules that must be on for this one to be on. */
  requires?: readonly string[];
  conflicts?: readonly string[];
  needsConnector?: readonly string[];
  /** The sectors that switch it on by default (all when left out). */
  sectors?: readonly SectorProfile[];
  /** Schema of the module's settings (a fragment of TenantConfig). */
  settings?: z.ZodType;
  /** Default settings per layer name; each must satisfy `settings`. */
  defaults?: Readonly<Partial<Record<"base" | SectorProfile, unknown>>>;
  permissions?: readonly string[];
  /** Tenant word keys the module uses. */
  words?: readonly string[];
}

export function defineManifest<M extends ModuleManifest>(m: M): M {
  return m;
}

export interface RegistryProblem {
  module: string;
  message: string;
}

/** The registry tests of spec 3.6 and T11. */
export function validateManifests(list: readonly ModuleManifest[]):
  RegistryProblem[] {
  const out: RegistryProblem[] = [];
  const bad = (module: string, message: string): number =>
    out.push({ module, message });
  const ids = new Set<string>();
  for (const m of list) {
    if (ids.has(m.id)) bad(m.id, "duplicate module id");
    ids.add(m.id);
  }
  const perm = new Map<string, string>();
  for (const m of list) {
    for (const r of m.requires ?? []) {
      if (!ids.has(r)) bad(m.id, `requires "${r}", which is not registered`);
    }
    for (const r of m.conflicts ?? []) {
      if (!ids.has(r)) bad(m.id, `conflicts with unknown "${r}"`);
    }
    for (const w of m.words ?? []) {
      if (!(WORD_KEYS as readonly string[]).includes(w)) {
        bad(m.id, `uses the unknown word "${w}"`);
      }
    }
    for (const p of m.permissions ?? []) {
      const owner = perm.get(p);
      if (owner !== undefined) bad(m.id, `permission "${p}" is also ` +
        `declared by ${owner}`);
      perm.set(p, m.id);
    }
    if (m.settings !== undefined) {
      for (const [layer, d] of Object.entries(m.defaults ?? {})) {
        if (!m.settings.safeParse(d).success) {
          bad(m.id, `the ${layer} default does not satisfy the settings`);
        }
      }
    }
  }
  for (const id of cyclic(list)) bad(id, "is in a requires cycle");
  return out;
}

/** Ids that sit on a `requires` cycle. */
function cyclic(list: readonly ModuleManifest[]): string[] {
  const req = new Map(list.map((m) => [m.id, m.requires ?? []]));
  const out: string[] = [];
  for (const start of req.keys()) {
    const seen = new Set<string>();
    const walk = (id: string): boolean => {
      for (const n of req.get(id) ?? []) {
        if (n === start) return true;
        if (!seen.has(n)) {
          seen.add(n);
          if (walk(n)) return true;
        }
      }
      return false;
    };
    if (walk(start)) out.push(start);
  }
  return out;
}

/** True when the module is on for the tenant. A module the config does
 * not name follows the manifest's sector default. */
export function enabled(c: Pick<TenantConfig, "modules" | "sector">,
  id: string, manifests: readonly ModuleManifest[] = []): boolean {
  const m = c.modules[id];
  if (m !== undefined) return m.enabled;
  const d = manifests.find((x) => x.id === id);
  return d === undefined ? false
    : d.sectors === undefined || d.sectors.includes(c.sector.profile);
}

/** Dependency problems in a resolved config (T11, spec 2.4). */
export function dependencyProblems(
  c: Pick<TenantConfig, "modules" | "sector">,
  manifests: readonly ModuleManifest[]): RegistryProblem[] {
  const out: RegistryProblem[] = [];
  const known = new Set(manifests.map((m) => m.id));
  for (const id of Object.keys(c.modules)) {
    if (!known.has(id)) out.push({ module: id, message: "unknown module" });
  }
  for (const m of manifests) {
    if (!enabled(c, m.id, manifests)) continue;
    for (const r of m.requires ?? []) {
      if (!enabled(c, r, manifests)) out.push({ module: m.id,
        message: `needs "${r}", which is off` });
    }
    for (const r of m.conflicts ?? []) {
      if (enabled(c, r, manifests)) out.push({ module: m.id,
        message: `cannot run with "${r}"` });
    }
  }
  return out;
}
