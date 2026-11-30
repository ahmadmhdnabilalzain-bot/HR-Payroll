import { BASE } from "../layers/base";
import { SECTORS } from "../layers/sectors";
import { SUB_PROFILES_LAYERS } from "../layers/subprofiles";
import { ELNILEIN } from "../packs/elnilein";
import { MIRSAL } from "../packs/mirsal";
import { NAJMA } from "../packs/najma";
import { ZARQAN } from "../packs/zarqan";
import type { Layer, TenantConfig } from "./config";
import type { LayerInput } from "./merge";
import { packLayer, type TenantPack } from "./pack";
import { resolveLayers, type Resolution } from "./resolve";

/** The layers shipped in the repo, by the id a pack's `extends` names. */
export const LAYERS: Readonly<Record<string, LayerInput>> = {
  "base@1": BASE,
  ...SECTORS,
  ...SUB_PROFILES_LAYERS,
};

/** The packs the demo bundles, by tenant id (`?tenant=` in the demo). */
export const PACKS: Readonly<Record<string, TenantPack>> = {
  zarqan: ZARQAN,
  najma: NAJMA,
  mirsal: MIRSAL,
  elnilein: ELNILEIN,
};

export const DEFAULT_TENANT = "zarqan";

/** The layers a pack extends, lowest first, then the pack itself. */
export function layersOf(pack: TenantPack): LayerInput[] | string {
  const below: LayerInput[] = [];
  for (const id of pack.manifest.extends) {
    const l = LAYERS[id];
    if (l === undefined) return `unknown layer "${id}"`;
    below.push(l);
  }
  return [...below, packLayer(pack)];
}

/** Resolve a bundled pack to its TenantConfig. */
export function resolvePack(pack: TenantPack): Resolution {
  const layers = layersOf(pack);
  if (typeof layers === "string") {
    return { ok: false, problems: [{ where: "extends", message: layers }] };
  }
  return resolveLayers(layers);
}

/**
 * A config from a sector layer and a client patch, for tests and for
 * tenants that have no pack yet. Throws when the result is not valid.
 */
export function resolveSector(sector: "bank" | "insurer" | "sme",
  client: Layer = {}): TenantConfig {
  const below = LAYERS[`sector-${sector}@1`];
  const base = LAYERS["base@1"];
  if (below === undefined || base === undefined) {
    throw new Error(`no layers for ${sector}`);
  }
  const r = resolveLayers([base, below, { name: "client", id: "adhoc",
    version: "1", config: client }]);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
}
