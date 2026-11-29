import type {
  LayerName,
  SectorProfile,
  SubProfile,
  TenantConfig,
  WpsState,
} from "./config";
import { LAYERS, layersOf } from "./tenants";
import type { LayerInput } from "./merge";
import { digestMatches, TenantPackSchema, type TenantPack } from "./pack";
import { resolveLayers, type Problem } from "./resolve";

/**
 * Serving a stored tenant (tenant-configuration spec, step 11): from
 * what the database holds (the profile row, the config versions, the
 * company's own name) to the one resolved TenantConfig. Pure: the API
 * file does the SQL and calls this, so the rules sit beside the layers
 * they read and a test needs no database.
 *
 * The database stores three kinds of version (append only):
 * - `backfill`: made by the migration, an empty pack;
 * - `signup`: the first version of a new company, no settings;
 * - `route-change`: one setting (`payroll.wps`) written when an owner
 *   chose the salary-file route; the route itself lives in the profile
 *   row, which is the value the API trusts;
 * - `pack`: a configuration pack as applied (a client layer).
 * Any other shape is an error, never a quiet fallback.
 */

export interface StoredProfile {
  sector: SectorProfile;
  subProfile: SubProfile | null;
  kind: "production" | "sandbox";
  baseVersion: string;
  sectorVersion: string;
  wpsRoute: WpsState;
}

export interface StoredVersion {
  version: number;
  digest: string;
  pack: unknown;
}

export interface StoredTenant {
  company: { name: string; nameAr: string | null };
  /** Null: no profile row; the profile of a first signed-up company. */
  profile: StoredProfile | null;
  /** Ascending by version. */
  versions: readonly StoredVersion[];
}

export type VersionSource = "backfill" | "signup" | "route-change" | "pack";

const isObj = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v);

/** What a stored version is, or null when its shape is unknown. */
export function versionSource(v: StoredVersion): VersionSource | null {
  const p = v.pack;
  if (!isObj(p)) return null;
  if (v.digest === "backfill" && Object.keys(p).length === 0) {
    return "backfill";
  }
  // The first version a new company gets at signup: no settings yet.
  if (p["source"] === "signup" && isObj(p["config"]) &&
    Object.keys(p["config"]).length === 0) return "signup";
  if (p["source"] === "route-change" && isObj(p["config"]) &&
    Object.keys(p["config"]).join() === "payroll.wps") return "route-change";
  return TenantPackSchema.safeParse(p).success ? "pack" : null;
}

/** The profile a company has before anyone chose a route (as the
 * migration's backfill gives existing companies; the route is the safe
 * default, `required`). */
export const UNSET_PROFILE: StoredProfile = {
  sector: "sme", subProfile: null, kind: "production", baseVersion: "1",
  sectorVersion: "1", wpsRoute: "required",
};

export interface Served {
  config: TenantConfig;
  /** Dotted path to the layer that set the leaf. */
  provenance: Record<string, LayerName>;
  profileSet: boolean;
  current: { version: number; digest: string; source: VersionSource } | null;
  clientPackId: string | null;
}

export type ServeResult =
  | ({ ok: true } & Served)
  | { ok: false; problems: Problem[] };

const fail = (where: string, message: string): ServeResult =>
  ({ ok: false, problems: [{ where, message }] });

/**
 * The layers below the client: the base and sector layers the profile
 * names, at the versions it recorded. A layer this build does not ship
 * is an error (a version the code no longer has must not be guessed).
 */
function below(p: StoredProfile): LayerInput[] | string {
  const base = LAYERS[`base@${p.baseVersion}`];
  if (base === undefined) return `no base layer version ${p.baseVersion}`;
  const id = `sector-${p.sector}@${p.sectorVersion}`;
  const sector = LAYERS[id];
  return sector === undefined ? `no layer "${id}"` : [base, sector];
}

function lastPack(versions: readonly StoredVersion[]):
  { pack: TenantPack } | { problem: Problem } | null {
  let found: TenantPack | null = null;
  for (const v of versions) {
    const s = versionSource(v);
    if (s === null) {
      return { problem: { where: `versions[${v.version}]`,
        message: "unknown stored pack shape" } };
    }
    if (s === "pack") found = TenantPackSchema.parse(v.pack);
  }
  return found === null ? null : { pack: found };
}

/** True when `employer` followed the company name in the first
 * resolution, so it follows a renamed company too. */
const followsName = (employer: string, name: string): boolean =>
  employer === "" || employer === name;

export function resolveStored(s: StoredTenant): ServeResult {
  const profile = s.profile ?? UNSET_PROFILE;
  const lower = below(profile);
  if (typeof lower === "string") return fail("profile", lower);
  const last = lastPack(s.versions);
  if (last !== null && "problem" in last) {
    return { ok: false, problems: [last.problem] };
  }
  const pack = last === null ? null : last.pack;
  let layers: LayerInput[] = lower;
  if (pack !== null) {
    if (!digestMatches(pack)) {
      return fail("digest", "the stored pack does not match its digest");
    }
    const named = layersOf(pack);
    if (typeof named === "string") return fail("extends", named);
    const sector = `sector-${profile.sector}@${profile.sectorVersion}`;
    if (!pack.manifest.extends.includes(sector)) {
      return fail("extends", `the stored pack does not extend ${sector}, ` +
        "the layer the profile names");
    }
    layers = named;
  }
  const first = resolveLayers(layers);
  if (!first.ok) return first;
  // The stores the API already trusts win: the company record for the
  // name, the profile row for the sector details and the route.
  const c = first.config;
  const held: Record<string, unknown> = {
    identity: { name: s.company.name, nameAr: s.company.nameAr },
    sector: { subProfile: profile.subProfile },
    payroll: { wps: profile.wpsRoute },
    kind: profile.kind,
  };
  if (followsName(c.words.employer, c.identity.name)) {
    held["words"] = { employer: s.company.name };
  }
  if (s.company.nameAr !== null &&
    followsName(c.wordsAr.employer, c.identity.nameAr ?? "")) {
    held["wordsAr"] = { employer: s.company.nameAr };
  }
  const r = resolveLayers([...layers, { name: "client", id: "stored",
    version: "1", config: held as LayerInput["config"] }]);
  if (!r.ok) return r;
  const cur = s.versions[s.versions.length - 1];
  const source = cur === undefined ? null : versionSource(cur);
  return { ok: true, config: r.config, provenance: r.provenance,
    profileSet: s.profile !== null,
    current: cur === undefined || source === null ? null
      : { version: cur.version, digest: cur.digest, source },
    clientPackId: pack === null ? null : pack.manifest.id };
}

/** What every signed-in role may read (nothing of security, access,
 * integrations, retention or onboarding). */
export interface PublicView {
  name: string;
  nameAr: string | null;
  sector: string;
  subProfile: string | null;
  kind: "production" | "sandbox";
  wpsRoute: WpsState;
  words: Record<string, string>;
  wordsAr: Record<string, string>;
  modules: Record<string, { enabled: boolean; flags: Record<string,
    boolean> }>;
}

export function publicView(c: TenantConfig): PublicView {
  return {
    name: c.identity.name,
    nameAr: c.identity.nameAr,
    sector: c.sector.profile,
    subProfile: c.sector.subProfile,
    kind: c.kind,
    wpsRoute: c.payroll.wps,
    words: { ...c.words },
    wordsAr: { ...c.wordsAr },
    modules: Object.fromEntries(Object.entries(c.modules).map(([id, m]) =>
      [id, { enabled: m.enabled, flags: { ...m.flags } }])),
  };
}
