import {
  createHash,
  createPublicKey,
  verify,
  type KeyObject,
} from "node:crypto";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { ApiError } from "../http/errors";

/**
 * Applying a configuration pack on the server (security review item 10,
 * LEDGER 24ai). The pack code in `packages/tenant` runs in the browser
 * and says "signature not checked in the demo"; this is the check the
 * server does, and the only function here that writes a pack as a
 * version. Nothing routes to it yet (the pack registry is not built);
 * it is the one place that route must call.
 *
 * What it refuses, in order: a pack that is not a pack; a digest that
 * is not the SHA-256 of its manifest, config and assets (the same
 * canonical form as `digestOf` in packages/tenant, pinned by a test);
 * a missing signature; a signature from a key that is not on the
 * trusted list; a signature that does not verify over the digest; and a
 * pack that sets a client-owned key with no reviewer (the database
 * refuses that too, and a reviewer who is not a live owner or hr
 * member).
 */

/** The top-level keys the client owns; the SQL function of 2018 agrees. */
const CLIENT_OWNED = ["signing", "security", "retention"] as const;

export function setsClientOwnedKey(config: Record<string, unknown>)
  : boolean {
  return Object.keys(config).some((k) =>
    CLIENT_OWNED.some((o) => k === o || k.startsWith(`${o}.`)) ||
    k.startsWith("identity.letterhead") ||
    (k === "identity" && typeof config["identity"] === "object" &&
      config["identity"] !== null && "letterhead" in config["identity"]));
}

type Json = null | boolean | number | string | Json[] |
  { [k: string]: Json };

/** The canonical text of packages/tenant/src/sha256.ts, key for key. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(",")}]`;
  if (v !== null && typeof v === "object") {
    const rec = v as Record<string, unknown>;
    return `{${Object.keys(rec).sort().map((k) =>
      `${JSON.stringify(k)}:${canonical(rec[k])}`).join(",")}}`;
  }
  return JSON.stringify(v);
}

export function packDigest(p: { manifest: unknown; config: unknown;
  assets: unknown }): string {
  return `sha256-${createHash("sha256").update(canonical({
    manifest: p.manifest, config: p.config, assets: p.assets }))
    .digest("hex")}`;
}

/** key id to an ed25519 public key, 32 raw bytes in base64. */
export type PackSigners = Readonly<Record<string, string>>;

const SPKI_ED25519 = Buffer.from("302a300506032b6570032100", "hex");

function publicKey(raw: string): KeyObject | null {
  const bytes = Buffer.from(raw, "base64");
  if (bytes.length !== 32) return null;
  return createPublicKey({ key: Buffer.concat([SPKI_ED25519, bytes]),
    format: "der", type: "spki" });
}

/** PACK_SIGNING_KEYS: a JSON object of key id to public key. */
export function packSignersFrom(env: Record<string, string | undefined>)
  : PackSigners {
  const text = env.PACK_SIGNING_KEYS;
  if (text === undefined || text.trim() === "") return {};
  const parsed: unknown = JSON.parse(text);
  const ok = typeof parsed === "object" && parsed !== null &&
    !Array.isArray(parsed) && Object.values(parsed).every((v) =>
      typeof v === "string" && publicKey(v) !== null);
  if (!ok) {
    throw new Error("PACK_SIGNING_KEYS must be a JSON object of key id " +
      "to a 32 byte ed25519 public key in base64");
  }
  return parsed as PackSigners;
}

export type PackProblem = "format" | "digest" | "unsigned" | "unknown-key" |
  "bad-signature";

interface PackShape {
  packFormat: 1;
  manifest: unknown;
  config: Record<string, unknown>;
  assets: unknown;
  digest: string;
  signature?: { alg: string; keyId: string; sig: string };
}

const isPack = (p: unknown): p is PackShape => {
  const o = p as Partial<PackShape> | null;
  return typeof p === "object" && o !== null && o.packFormat === 1 &&
    typeof o.digest === "string" && /^sha256-[0-9a-f]{64}$/.test(o.digest) &&
    typeof o.config === "object" && o.config !== null &&
    !Array.isArray(o.config) && o.manifest !== undefined &&
    typeof o.assets === "object" && o.assets !== null;
};

/** Null when the pack is sound, else the first thing wrong with it. */
export function packProblem(p: unknown, signers: PackSigners)
  : PackProblem | null {
  if (!isPack(p)) return "format";
  if (packDigest(p) !== p.digest) return "digest";
  const s = p.signature;
  if (s === undefined) return "unsigned";
  if (s.alg !== "ed25519" || typeof s.keyId !== "string" ||
    typeof s.sig !== "string") return "format";
  const raw = Object.hasOwn(signers, s.keyId) ? signers[s.keyId] : undefined;
  const key = raw === undefined ? null : publicKey(raw);
  if (key === null) return "unknown-key";
  const good = verify(null, Buffer.from(p.digest, "utf8"), key,
    Buffer.from(s.sig, "base64"));
  return good ? null : "bad-signature";
}

export interface PackApply {
  companyId: string;
  /** The user applying the pack. */
  appliedBy: string;
  /** A second person: a live owner or hr member of the company. */
  reviewedBy: string | null;
  pack: unknown;
  signers: PackSigners;
}

/**
 * Writes the pack as the company's next config version and moves the
 * current pointer, in the caller's transaction. It does not touch the
 * profile: a sector change is a separate step that the guard of 2018
 * lets through only beside a reviewed version.
 */
export async function applyPack(tx: Db, deps: HandlerDeps, a: PackApply)
  : Promise<{ version: number; digest: string }> {
  const problem = packProblem(a.pack, a.signers);
  if (problem !== null) {
    throw new ApiError("VALIDATION_FAILED",
      `The pack was refused (${problem})`);
  }
  const pack = a.pack as PackShape;
  if (setsClientOwnedKey(pack.config) && a.reviewedBy === null) {
    throw new ApiError("VALIDATION_FAILED",
      "The pack sets a client-owned key and needs a reviewer");
  }
  // The person who applies a pack is not the person who reviews it.
  if (a.reviewedBy !== null && a.reviewedBy === a.appliedBy) {
    throw new ApiError("SOD_VIOLATION");
  }
  await tx.query("SELECT 1 FROM companies WHERE id = $1 FOR UPDATE",
    [a.companyId]);
  const at = deps.now().toISOString();
  const [latest] = await tx.query<{ version: number }>(
    `SELECT max(version) AS version FROM tenant_config_versions
     WHERE company_id = $1`, [a.companyId]);
  const [current] = await tx.query<{ version_id: string }>(
    "SELECT version_id FROM tenant_config_current WHERE company_id = $1",
    [a.companyId]);
  const version = (latest?.version ?? 0) + 1;
  const id = deps.newId();
  await tx.query(
    `INSERT INTO tenant_config_versions (id, company_id, version,
       parent_id, digest, pack, applied_by, reviewed_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, a.companyId, version, current?.version_id ?? null, pack.digest,
      JSON.stringify(a.pack as Json), a.appliedBy, a.reviewedBy, at]);
  await tx.query(
    `INSERT INTO tenant_config_current (company_id, version_id, updated_at)
     VALUES ($1, $2, $3) ON CONFLICT (company_id)
     DO UPDATE SET version_id = $2, updated_at = $3`,
    [a.companyId, id, at]);
  await appendAudit(tx, { companyId: a.companyId, at,
    actorUserId: a.appliedBy, action: "tenant.pack.applied",
    entityType: "company", entityId: a.companyId, data: { version } });
  return { version, digest: pack.digest };
}
