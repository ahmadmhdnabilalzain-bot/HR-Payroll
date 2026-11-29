import { z } from "zod";
import { LAYER_NAMES, type Json, type Layer } from "./config";
import { canonical, sha256 } from "./sha256";

/**
 * The configuration pack (spec 3.1): one JSON file per layer, strict,
 * canonical, versioned. A pack holds configuration only; people, pay
 * and records are never in a pack, and a scan refuses secrets and
 * personal data.
 */

const JsonValue: z.ZodType<Json> = z.lazy(() => z.union([
  z.null(), z.boolean(), z.number(), z.string(),
  z.array(JsonValue), z.record(z.string(), JsonValue),
]));

const HASH = /^sha256-[0-9a-f]{64}$/;

export const PackManifest = z.strictObject({
  id: z.string().min(1),
  kind: z.enum(LAYER_NAMES),
  extends: z.array(z.string()),
  version: z.string().min(1),
  createdAt: z.string(),
  author: z.string(),
  requires: z.strictObject({
    app: z.string().optional(),
    modules: z.array(z.string()).optional(),
  }).optional(),
});

export const TenantPackSchema = z.strictObject({
  packFormat: z.literal(1),
  manifest: PackManifest,
  config: z.record(z.string(), JsonValue),
  /** Asset name to the SHA-256 of its bytes. */
  assets: z.record(z.string(), z.string().regex(HASH)),
  /** Sandbox packs only: names a seed generator, never data. */
  seed: z.strictObject({ profile: z.string(), rng: z.number().int() })
    .optional(),
  digest: z.string().regex(HASH),
  signature: z.strictObject({ alg: z.literal("ed25519"),
    keyId: z.string(), sig: z.string() }).optional(),
});
export type TenantPack = z.infer<typeof TenantPackSchema>;
export type PackBody = Omit<TenantPack, "digest" | "signature">;

/** SHA-256 of the canonical manifest, config and assets (spec 3.2). */
export function digestOf(p: PackBody | TenantPack): string {
  return `sha256-${sha256(canonical({ manifest: p.manifest,
    config: p.config, assets: p.assets }))}`;
}

export function buildPack(body: PackBody): TenantPack {
  return { ...body, digest: digestOf(body) };
}

export function digestMatches(p: TenantPack): boolean {
  return digestOf(p) === p.digest;
}

/** The pack as a layer (the client layer, or any other). */
export function packLayer(p: TenantPack) {
  return { name: p.manifest.kind, id: p.manifest.id,
    version: p.manifest.version, config: p.config as Layer };
}

/** The demo checks the digest only (spec 3.2); the server checks the
 * signature at apply time. */
export const SIGNATURE_NOTE = "signature not checked in the demo";

const SECRET_KEY =
  /(password|passwd|token|api[-_]?key|private[-_]?key|^secret$)/i;
const VALUE_PATTERNS: readonly [string, RegExp][] = [
  ["IBAN", /\bAE\d{21}\b/],
  ["Emirates ID", /\b784-?\d{4}-?\d{7}-?\d\b/],
  ["email address", /[\w.+-]+@[\w-]+\.[\w.-]+/],
  ["card number", /\b(?:\d[ -]?){13,19}\b/],
  ["key", /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{8,}/],
  ["key", /\bAKIA[0-9A-Z]{16}\b/],
  ["token", /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
];

export interface Found {
  path: string;
  what: string;
}

/** Fields that look like a secret or personal data (spec 3.1). */
export function scanForSecrets(v: Json, path = ""): Found[] {
  if (typeof v === "string") {
    const hit = VALUE_PATTERNS.find(([, re]) => re.test(v));
    return hit === undefined ? [] : [{ path, what: hit[0] }];
  }
  if (Array.isArray(v)) {
    return v.flatMap((x, i) => scanForSecrets(x, `${path}[${i}]`));
  }
  if (v !== null && typeof v === "object") {
    return Object.entries(v).flatMap(([k, x]) => {
      const here = path === "" ? k : `${path}.${k}`;
      const own: Found[] = SECRET_KEY.test(k) && typeof x === "string" &&
        x !== "" ? [{ path: here, what: "secret value" }] : [];
      return [...own, ...scanForSecrets(x, here)];
    });
  }
  return [];
}
