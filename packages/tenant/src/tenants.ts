import { BASE } from "../layers/base";
import { SECTORS } from "../layers/sectors";
import { ZARQAN } from "../packs/zarqan";
import type { LayerInput } from "./merge";
import { packLayer, type TenantPack } from "./pack";
import { resolveLayers, type Resolution } from "./resolve";

/** The layers shipped in the repo, by the id a pack's `extends` names. */
export const LAYERS: Readonly<Record<string, LayerInput>> = {
  "base@1": BASE,
  ...SECTORS,
};

/** The packs the demo bundles, by tenant id (`?tenant=` in the demo). */
export const PACKS: Readonly<Record<string, TenantPack>> = {
  zarqan: ZARQAN,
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
