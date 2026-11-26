import {
  createHash,
  createPrivateKey,
  createPublicKey,
  sign,
  type KeyObject,
} from "node:crypto";
import type { VerificationKey } from "@payroll/contract";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { sealerFor } from "../people/employees";

/**
 * Per-company Ed25519 keys (Ruling 9). The 32-byte seed is sealed with
 * the company data key (AAD `<company>:verification_keys:seed_enc:
 * <kid>`); the private key exists only in memory while signing. Seeds,
 * private keys and signatures never reach logs, audit or responses.
 */
const PKCS8_PREFIX = Buffer.from("302e020100300506032b657004220420", "hex");
const TABLE = "verification_keys";

export interface KeyRow {
  kid: string;
  status: VerificationKey["status"];
  public_key: string;
  seed_enc: string;
  created_at: string;
}

function privateFromSeed(seed: Uint8Array): KeyObject {
  return createPrivateKey({ key: Buffer.concat([PKCS8_PREFIX, seed]),
    format: "der", type: "pkcs8" });
}

/** The raw 32-byte public key of a private key. */
function rawPublic(k: KeyObject): Uint8Array {
  const der = createPublicKey(k).export({ format: "der", type: "spki" });
  return new Uint8Array(der.subarray(der.length - 32));
}

export function publicKeyPem(raw: Uint8Array): string {
  const spki = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"),
    raw]);
  return createPublicKey({ key: spki, format: "der", type: "spki" })
    .export({ format: "pem", type: "spki" }).toString();
}

export function publicKeyObject(rowPublic: string): KeyObject {
  const spki = Buffer.concat([Buffer.from("302a300506032b6570032100", "hex"),
    Buffer.from(rowPublic, "base64")]);
  return createPublicKey({ key: spki, format: "der", type: "spki" });
}

export const toKeyView = (r: KeyRow): VerificationKey => ({ kid: r.kid,
  status: r.status, createdAt: r.created_at,
  publicKeyPem: publicKeyPem(new Uint8Array(Buffer.from(r.public_key,
    "base64"))) });

async function createKey(tx: Db, deps: HandlerDeps, c: string)
  : Promise<void> {
  const seed = deps.randomBytes(32);
  const pub = rawPublic(privateFromSeed(seed));
  const kid = createHash("sha256").update(pub).digest("hex").slice(0, 16);
  const s = await sealerFor(tx, deps, c, TABLE);
  await tx.query(`INSERT INTO verification_keys (company_id, kid, status,
      public_key, seed_enc, created_at) VALUES ($1, $2, 'active', $3, $4,
      $5) ON CONFLICT DO NOTHING`, [c, kid, Buffer.from(pub)
    .toString("base64"), s.seal("seed_enc", kid,
    Buffer.from(seed).toString("base64")), deps.now().toISOString()]);
}

async function activeRow(tx: Db, c: string): Promise<KeyRow | null> {
  const [r] = await tx.query<KeyRow>(`SELECT * FROM verification_keys
    WHERE company_id = $1 AND status = 'active'`, [c]);
  return r ?? null;
}

/** The company's active key, created on first use. */
export async function activeKey(tx: Db, deps: HandlerDeps, c: string)
  : Promise<{ kid: string; privateKey: KeyObject }> {
  let row = await activeRow(tx, c);
  if (row === null) {
    await createKey(tx, deps, c);
    row = await activeRow(tx, c);
  }
  const s = await sealerFor(tx, deps, c, TABLE);
  const seed = Buffer.from(s.open("seed_enc", row!.kid, row!.seed_enc)!,
    "base64");
  return { kid: row!.kid, privateKey: privateFromSeed(seed) };
}

export async function signWithCompanyKey(tx: Db, deps: HandlerDeps,
  c: string, message: Uint8Array)
  : Promise<{ kid: string; signature: Uint8Array }> {
  const k = await activeKey(tx, deps, c);
  return { kid: k.kid, signature: new Uint8Array(sign(null, message,
    k.privateKey)) };
}

export async function listKeys(ctx: ReqCtx)
  : Promise<{ items: VerificationKey[] }> {
  const rows = await ctx.tx.query<KeyRow>(`SELECT * FROM verification_keys
    WHERE company_id = $1 ORDER BY created_at DESC, kid`,
  [ctx.tenant!.companyId]);
  return { items: rows.map(toKeyView) };
}

async function audit(ctx: ReqCtx, action: string, kid: string) {
  await ownerAudit(ctx.tx, { companyId: ctx.tenant!.companyId,
    at: ctx.deps.now().toISOString(), actorUserId: ctx.user!.id, action,
    entityType: "verification-key", entityId: null, data: { kid } });
}

/** Owner with MFA: the active key retires (still verifies). */
export async function rotateKey(ctx: ReqCtx): Promise<VerificationKey> {
  const c = ctx.tenant!.companyId;
  await ctx.tx.query(`UPDATE verification_keys SET status = 'retired',
    retired_at = $2 WHERE company_id = $1 AND status = 'active'`,
  [c, ctx.deps.now().toISOString()]);
  await createKey(ctx.tx, ctx.deps, c);
  const row = (await activeRow(ctx.tx, c))!;
  await audit(ctx, "verification.key-rotated", row.kid);
  return toKeyView(row);
}

/** Owner with MFA: its seals answer `revoked` from now on. */
export async function revokeKey(ctx: ReqCtx<unknown, unknown,
  { kid: string }>): Promise<VerificationKey> {
  const c = ctx.tenant!.companyId;
  const [r] = await ctx.tx.query<KeyRow>(`SELECT * FROM verification_keys
    WHERE company_id = $1 AND kid = $2 FOR UPDATE`, [c, ctx.params.kid]);
  if (r === undefined) throw new ApiError("KEY_NOT_FOUND");
  if (r.status === "revoked") throw new ApiError("KEY_ALREADY_REVOKED");
  const [row] = await ctx.tx.query<KeyRow>(`UPDATE verification_keys SET
    status = 'revoked', revoked_at = $3 WHERE company_id = $1 AND kid = $2
    RETURNING *`, [c, r.kid, ctx.deps.now().toISOString()]);
  await audit(ctx, "verification.key-revoked", r.kid);
  return toKeyView(row!);
}
