import {
  LAYER_NAMES,
  TenantConfigSchema,
  type Json,
  type LayerName,
  type TenantConfig,
} from "./config";
import { mergeLayers, type LayerInput } from "./merge";

export interface Problem {
  /** Where: a dotted key path, a layer, or a module id. */
  where: string;
  message: string;
}

export type Resolution =
  | { ok: true; config: TenantConfig;
    provenance: Record<string, LayerName> }
  | { ok: false; problems: Problem[] };

/**
 * Merge the layers (lowest first), then check the result against the
 * strict schema: an unknown key or a wrong type in any layer shows up
 * here with its path. A layer is valid only as part of a resolution
 * (spec 3.1: unknown keys are errors).
 */
export function resolveLayers(layers: readonly LayerInput[]): Resolution {
  // A lock binds the layers after the one that declares it, so the
  // order is the rule: base, sector, sub-profile, client.
  const order: Problem[] = [];
  layers.forEach((l, i) => {
    const before = layers[i - 1];
    if (before !== undefined && LAYER_NAMES.indexOf(l.name) <
      LAYER_NAMES.indexOf(before.name)) {
      order.push({ where: "extends", message: `${l.name} "${l.id}" ` +
        `comes after ${before.name} "${before.id}": layers go base, ` +
        "sector, sub-profile, client" });
    }
  });
  if (order.length > 0) return { ok: false, problems: order };
  const m = mergeLayers(layers);
  const problems: Problem[] = m.errors.map((e) => ({
    where: e.key, message: `${e.layer}: ${e.message}` }));
  const parsed = TenantConfigSchema.safeParse(m.value as Json);
  if (!parsed.success) {
    for (const i of parsed.error.issues) {
      problems.push({ where: i.path.join("."), message: i.message });
    }
  }
  if (problems.length > 0 || !parsed.success) {
    return { ok: false, problems };
  }
  return { ok: true, config: parsed.data, provenance: m.provenance };
}
