import {
  SECTOR_PROFILES,
  SUB_PROFILES,
  type Json,
  type SectorProfile,
  type SubProfile,
} from "./config";
import { diffConfig, summarise, type Change } from "./diff";
import {
  buildPack,
  scanForSecrets,
  TenantPackSchema,
  type TenantPack,
} from "./pack";
import { resolvePack } from "./tenants";

/**
 * Pack tools (spec step 12): compare two packs, and make the pack of a
 * new client. Both are pure; the command line (cli.ts) reads and writes
 * files around them.
 */

export interface PackDiff {
  ok: boolean;
  problems: string[];
  from: string;
  to: string;
  changes: Change[];
  summary: string[];
}

const label = (p: TenantPack): string =>
  `${p.manifest.id}@${p.manifest.version}`;

/** What differs between two packs once each is resolved on its own
 * layers (so a change of sector shows as the words, route and modules
 * it moves). Each change carries the layer of the second pack that set
 * the new value. */
export function diffPacks(a: unknown, b: unknown): PackDiff {
  const pa = TenantPackSchema.safeParse(a);
  const pb = TenantPackSchema.safeParse(b);
  const problems: string[] = [];
  if (!pa.success) problems.push(`first pack: ${pa.error.message}`);
  if (!pb.success) problems.push(`second pack: ${pb.error.message}`);
  if (!pa.success || !pb.success) {
    return { ok: false, problems, from: "", to: "", changes: [],
      summary: [] };
  }
  const ra = resolvePack(pa.data);
  const rb = resolvePack(pb.data);
  if (!ra.ok) problems.push(...ra.problems.map((p) =>
    `first pack: ${p.where}: ${p.message}`));
  if (!rb.ok) problems.push(...rb.problems.map((p) =>
    `second pack: ${p.where}: ${p.message}`));
  if (!ra.ok || !rb.ok) {
    return { ok: false, problems, from: label(pa.data),
      to: label(pb.data), changes: [], summary: [] };
  }
  const changes = diffConfig(ra.config as unknown as Json,
    rb.config as unknown as Json, rb.provenance);
  return { ok: true, problems: [], from: label(pa.data),
    to: label(pb.data), changes, summary: summarise(changes) };
}

export interface ScaffoldInput {
  /** The tenant id: lower case letters, digits and hyphens. */
  id: string;
  name: string;
  nameAr?: string | null;
  sector: SectorProfile;
  subProfile?: SubProfile | null;
  /** A new client starts as a sandbox until it is promoted. */
  kind?: "production" | "sandbox";
  /** The date the pack is made (the caller's clock). */
  createdAt: string;
  author?: string;
}

const ID = /^[a-z][a-z0-9-]{1,40}$/;

export type Scaffolded =
  | { ok: true; pack: TenantPack }
  | { ok: false; problems: string[] };

/**
 * The starting pack of a new client: its name and sector, nothing
 * invented. No licence number, address, telephone, tax number, e-mail,
 * colour or logo is written; the identity fields that need the client's
 * own facts stay empty, and the lint says so until they are filled.
 */
export function scaffoldPack(i: ScaffoldInput): Scaffolded {
  const problems: string[] = [];
  if (!ID.test(i.id)) problems.push("id: lower case letters, digits " +
    "and hyphens, starting with a letter");
  if (i.name.trim() === "") problems.push("name: required");
  if (!(SECTOR_PROFILES as readonly string[]).includes(i.sector)) {
    problems.push(`sector: one of ${SECTOR_PROFILES.join(", ")}`);
  }
  const sub = i.subProfile ?? null;
  if (sub !== null && i.sector !== "sme") problems.push(
    "sub-profile: only a small or medium company has one");
  if (sub !== null && !(SUB_PROFILES as readonly string[]).includes(sub)) {
    problems.push(`sub-profile: one of ${SUB_PROFILES.join(", ")}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(i.createdAt)) problems.push(
    "createdAt: YYYY-MM-DD");
  const nameAr = i.nameAr ?? null;
  for (const [k, v] of [["name", i.name], ["nameAr", nameAr ?? ""]]) {
    for (const f of scanForSecrets(v as Json, k)) problems.push(
      `${f.path}: looks like a ${f.what}`);
  }
  if (problems.length > 0) return { ok: false, problems };
  const name = i.name.trim();
  const config: Record<string, Json> = {
    identity: { name, nameAr, legalName: name },
    words: { employer: name },
    wordsAr: nameAr === null ? {} : { employer: nameAr },
    kind: i.kind ?? "sandbox",
  };
  if (sub !== null) config["sector"] = { subProfile: sub };
  return { ok: true, pack: buildPack({
    packFormat: 1,
    manifest: { id: i.id, kind: "client",
      extends: ["base@1", `sector-${i.sector}@1`], version: "0.1.0",
      createdAt: i.createdAt, author: i.author ?? "scaffold" },
    config, assets: {} }) };
}

/** The pack as JSON text, one key per line. */
export const packJson = (p: TenantPack): string =>
  `${JSON.stringify(p, null, 2)}\n`;

const CONST = (id: string): string =>
  id.toUpperCase().replace(/[^A-Z0-9]+/g, "_");

/** The pack as a TypeScript file for `packages/tenant/packs`, and the
 * lines to add to `PACKS` (the command prints them; it edits no file). */
export function packSource(p: TenantPack, tenantId: string):
  { file: string; registration: string[] } {
  const name = CONST(tenantId);
  const body = {
    packFormat: p.packFormat, manifest: p.manifest, config: p.config,
    assets: p.assets,
  };
  const text = JSON.stringify(body, null, 2);
  const file = `import { buildPack, type TenantPack } from "../src/pack";

/**
 * The pack of ${p.manifest.id}: made by the scaffold command. Fill in the
 * client's own facts (address, telephone, letterhead) from the client;
 * add nothing the client has not given.
 */
export const ${name}: TenantPack = buildPack(${text});
`;
  return { file, registration: [
    `import { ${name} } from "../packs/${tenantId}";`,
    `${JSON.stringify(tenantId)}: ${name},`] };
}
