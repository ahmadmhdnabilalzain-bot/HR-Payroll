import type { Json, TenantConfig } from "./config";
import { diffConfig, summarise, type Change } from "./diff";
import type { LayerInput } from "./merge";
import {
  digestMatches,
  packLayer,
  scanForSecrets,
  TenantPackSchema,
  type TenantPack,
} from "./pack";
import {
  dependencyProblems,
  enabled,
  type ModuleManifest,
} from "./registry";
import { resolveLayers, type Problem } from "./resolve";

/**
 * Dry-run apply (spec 3.4): validate a pack against the layers it
 * extends and report what applying it would change. It writes nothing
 * and changes nothing it was given: `writes` is always 0.
 */
export interface DryRunInput {
  /** The live config, or null for a new tenant. */
  current: TenantConfig | null;
  pack: unknown;
  /** The layers the pack extends, lowest first (base, sector, ...). */
  below: readonly LayerInput[];
  manifests: readonly ModuleManifest[];
  /** Rule-pack ids this build ships; omit to skip the check. */
  knownRulePacks?: readonly string[];
}

export interface Impact {
  module: string;
  effect: "hidden" | "shown";
  note: string;
}

export interface DryRunResult {
  ok: boolean;
  problems: Problem[];
  config: TenantConfig | null;
  changes: Change[];
  summary: string[];
  impact: Impact[];
  /** Nothing is written by a dry run. */
  writes: 0;
}

const fail = (problems: Problem[]): DryRunResult => ({ ok: false, problems,
  config: null, changes: [], summary: [], impact: [], writes: 0 });

export function dryRunApply(i: DryRunInput): DryRunResult {
  const parsed = TenantPackSchema.safeParse(i.pack);
  if (!parsed.success) {
    return fail(parsed.error.issues.map((x) => ({
      where: x.path.join("."), message: x.message })));
  }
  const pack: TenantPack = parsed.data;
  const problems: Problem[] = [];
  if (!digestMatches(pack)) problems.push({ where: "digest",
    message: "the digest does not match the manifest, config and assets" });
  for (const f of scanForSecrets(pack.config as Json)) {
    problems.push({ where: f.path,
      message: `looks like a ${f.what}; packs hold configuration only` });
  }
  // The layers handed in must be the ones the pack extends, in order.
  const named = i.below.map((l) => `${l.id}@${l.version}`);
  if (JSON.stringify(named) !== JSON.stringify(pack.manifest.extends)) {
    return fail([...problems, { where: "extends", message: "the pack " +
      `extends ${pack.manifest.extends.join(", ")} but ` +
      `${named.join(", ")} were given` }]);
  }
  const res = resolveLayers([...i.below, packLayer(pack)]);
  if (!res.ok) return fail([...problems, ...res.problems]);
  const config = res.config;
  for (const p of dependencyProblems(config, i.manifests)) {
    problems.push({ where: `modules.${p.module}`, message: p.message });
  }
  if (i.knownRulePacks !== undefined) {
    for (const id of Object.keys(config.rulePacks)) {
      if (!i.knownRulePacks.includes(id)) problems.push({
        where: `rulePacks.${id}`, message: "this build has no such pack" });
    }
  }
  if (problems.length > 0) return fail(problems);
  const changes = i.current === null ? []
    : diffConfig(i.current as unknown as Json, config as unknown as Json,
      res.provenance);
  return { ok: true, problems: [], config, changes,
    summary: summarise(changes), impact: impactOf(i, config), writes: 0 };
}

/** What switching modules does to what people see (data stays). */
function impactOf(i: DryRunInput, next: TenantConfig): Impact[] {
  if (i.current === null) return [];
  const out: Impact[] = [];
  for (const m of i.manifests) {
    const was = enabled(i.current, m.id, i.manifests);
    const now = enabled(next, m.id, i.manifests);
    if (was && !now) out.push({ module: m.id, effect: "hidden",
      note: "its records stay and are not shown; they return when it is " +
        "switched on" });
    if (!was && now) out.push({ module: m.id, effect: "shown",
      note: "its screens appear for the roles that may open them" });
  }
  return out;
}
