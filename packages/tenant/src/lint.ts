import { CLAIM_PATTERN, SEED_WORDS } from "../layers/vocabulary";
import { dryRunApply } from "./dry-run";
import {
  SECTOR_PROFILES,
  type Json,
  type SectorProfile,
} from "./config";
import { LAYERS, layersOf, PACKS } from "./tenants";
import { packLayer, TenantPackSchema, type TenantPack } from "./pack";
import type { ModuleManifest } from "./registry";
import { resolveLayers } from "./resolve";

/**
 * Pack lint (spec step 12). `lintPack` is the one definition of the
 * rules that used to live only inside tests: the command line and the
 * acceptance tests both call it. Errors stop a pack; warnings say what
 * a person should look at before it is used.
 */
export interface Finding {
  level: "error" | "warn";
  rule: string;
  where: string;
  message: string;
}

export { CLAIM_PATTERN, CLAIM_WORDS } from "../layers/vocabulary";

const ARABIC_LETTER = /[؀-ۿ]/;
/** Words that carry a name or a file format, so no Arabic letters is
 * fine. */
const NEEDS_NO_ARABIC = new Set(["fileFormat", "payrollBankName"]);

/** Every string in a JSON value with its dotted path. */
export function stringsAt(v: Json, path = ""): { path: string;
  text: string }[] {
  if (typeof v === "string") return [{ path, text: v }];
  if (Array.isArray(v)) {
    return v.flatMap((x, i) => stringsAt(x, `${path}[${i}]`));
  }
  if (v !== null && typeof v === "object") {
    return Object.entries(v).flatMap(([k, x]) =>
      stringsAt(x, path === "" ? k : `${path}.${k}`));
  }
  return [];
}

const err = (rule: string, where: string, message: string): Finding =>
  ({ level: "error", rule, where, message });
const warn = (rule: string, where: string, message: string): Finding =>
  ({ level: "warn", rule, where, message });

export interface LintOptions {
  /** Module ids this build ships; omit to skip the unknown-module check. */
  knownModules?: readonly string[];
}

/** The names of the other bundled clients, which a pack must not carry. */
function otherClientNames(own: string): string[] {
  const out: string[] = [];
  for (const p of Object.values(PACKS)) {
    if (p.manifest.id === own) continue;
    const id = p.config["identity"];
    if (id === null || typeof id !== "object" || Array.isArray(id)) continue;
    for (const k of ["name", "nameAr"]) {
      const n = (id as Record<string, Json>)[k];
      if (typeof n === "string" && n !== "") out.push(n);
    }
  }
  return out;
}

const sectorOf = (p: TenantPack): SectorProfile | null => {
  const id = p.manifest.extends.find((x) => x.startsWith("sector-"));
  const name = id?.slice("sector-".length).replace(/@.*$/, "");
  return SECTOR_PROFILES.find((s) => s === name) ?? null;
};

export function lintPack(input: unknown, o: LintOptions = {}): Finding[] {
  const parsed = TenantPackSchema.safeParse(input);
  if (!parsed.success) {
    return parsed.error.issues.map((i) => err("schema",
      i.path.join(".") || "pack", i.message));
  }
  const pack = parsed.data;
  const layers = layersOf(pack);
  if (typeof layers === "string") return [err("extends", "extends", layers)];
  // The layers under the pack (layersOf ends with the pack itself).
  const below = layers.slice(0, -1);
  // Without a module list the pack's own modules count as known, so
  // only a list from the build can call a module unknown.
  const pre = resolveLayers([...below, packLayer(pack)]);
  const ids = o.knownModules ?? (pre.ok ? Object.keys(pre.config.modules)
    : []);
  const manifests: ModuleManifest[] = ids.map((id) => ({ id }));
  const run = dryRunApply({ current: null, pack, below, manifests });
  const out: Finding[] = run.problems.map((p) =>
    err("valid", p.where, p.message));
  if (run.config === null) return out;
  const c = run.config;
  const sector = sectorOf(pack);
  if (sector !== null && c.sector.profile !== sector) {
    out.push(err("sector", "sector.profile", `the pack extends the ` +
      `${sector} layer but sets the profile to ${c.sector.profile}`));
  }
  const strings = stringsAt(pack.config as Json);
  for (const s of strings) {
    if (CLAIM_PATTERN.test(s.text)) {
      out.push(err("claims", s.path, "states a legal or regulatory " +
        "status; a pack never does"));
    }
  }
  const foreign = otherClientNames(pack.manifest.id);
  for (const s of strings) {
    const hit = foreign.find((n) => s.text.includes(n));
    if (hit !== undefined) out.push(err("other-client", s.path,
      `carries the name of another client (${hit})`));
  }
  if (sector !== null) {
    for (const [other, re] of Object.entries(SEED_WORDS)) {
      if (other === sector || re === null) continue;
      for (const s of strings) {
        if (re.test(s.text)) out.push(err("vocabulary", s.path,
          `reads as ${other} vocabulary in a ${sector} pack`));
      }
    }
  }
  const l = c.identity.letterhead;
  if ((l.brandColour !== null || l.logoAssetId !== null) &&
    (!l.demoMark || c.kind !== "sandbox")) {
    out.push(err("demo-mark", "identity.letterhead", "a brand colour or " +
      "a logo slot needs demoMark on and a sandbox tenant (ruling 24u)"));
  }
  return [...out, ...softRules(pack, c)];
}

type Config = NonNullable<ReturnType<typeof dryRunApply>["config"]>;

function softRules(pack: TenantPack, c: Config): Finding[] {
  const out: Finding[] = [];
  if (pack.manifest.kind !== "client") out.push(warn("kind",
    "manifest.kind", "a client pack has the kind \"client\""));
  if (!/^\d+\.\d+\.\d+$/.test(pack.manifest.version)) out.push(warn(
    "version", "manifest.version", "not a three-part version"));
  if (c.identity.name === "") out.push(warn("identity", "identity.name",
    "the company has no name"));
  if (c.words.employer === "") out.push(warn("employer",
    "words.employer", "no employer word: screens that use it show a gap"));
  else if (c.words.employer !== c.identity.name) out.push(warn(
    "employer", "words.employer", "differs from the company name"));
  if (c.identity.address.length === 0) out.push(warn("identity",
    "identity.address", "no address for the letterhead"));
  if (c.identity.nameAr === null) out.push(warn("arabic",
    "identity.nameAr", "no Arabic name"));
  else if (c.wordsAr.employer === "") out.push(warn("arabic",
    "wordsAr.employer", "an Arabic name is set but no Arabic employer " +
      "word"));
  for (const [k, v] of Object.entries(c.wordsAr)) {
    if (v !== "" && !ARABIC_LETTER.test(v) && !NEEDS_NO_ARABIC.has(k)) {
      out.push(warn("arabic", `wordsAr.${k}`,
        "has no Arabic letters; it may be an English word left in"));
    }
  }
  for (const [k, v] of Object.entries(c.words)) {
    if (v !== "" && c.wordsAr[k as keyof typeof c.wordsAr] === "") {
      out.push(warn("arabic", `wordsAr.${k}`,
        "the English word is set but the Arabic one is empty"));
    }
  }
  return out;
}

/** The text a layer or pack holds, for tests that scan every one. */
export function allLayerStrings(): string[] {
  return [...Object.values(PACKS).map((p) => p.config),
    ...Object.values(LAYERS).map((l) => l.config)]
    .flatMap((x) => stringsAt(x as Json).map((s) => s.text));
}
