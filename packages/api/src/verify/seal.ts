import { timingSafeEqual, verify } from "node:crypto";
import {
  VERIFY_STATEMENT,
  type Payslip,
  type VerifyResult,
} from "@payroll/contract";
import { canonicalJson, sha256Hex } from "../audit/canonical";
import { ownerAudit } from "../audit/owner-audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import type { ReqCtx } from "../http/context";
import { sealerFor } from "../people/employees";
import { publicKeyObject, signWithCompanyKey, type KeyRow } from "./keys";
import {
  formatToken,
  parseToken,
  sealBody,
  sealMessage,
  type ParsedToken,
} from "./token";

interface SlipRow { id: string; body_enc: string; run_status: string;
  pay_run_id: string }

/** A payslip body (decrypted) and its run's status, or null. */
export async function loadSlip(tx: Db, deps: HandlerDeps, c: string,
  id: string): Promise<{ payslip: Payslip; runStatus: string } | null> {
  const [r] = await tx.query<SlipRow>(`SELECT p.id, p.body_enc,
      p.pay_run_id, r.status AS run_status FROM payslips p
    JOIN pay_runs r ON r.company_id = p.company_id AND r.id = p.pay_run_id
    WHERE p.company_id = $1 AND p.id = $2`, [c, id]);
  if (r === undefined) return null;
  const s = await sealerFor(tx, deps, c, "payslips");
  return { payslip: JSON.parse(s.open("body_enc", r.id, r.body_enc)!),
    runStatus: r.run_status };
}

const bodyHash = (p: Payslip) => sha256Hex(canonicalJson(sealBody(p)));

/**
 * Signs one payslip with the active key and stores the seal. The token
 * is stored sealed under the company key (AAD names the payslip and
 * key), so a database reader cannot replay it through the public
 * route. An existing seal of the same key is never revived.
 */
async function sealOne(tx: Db, deps: HandlerDeps, c: string, p: Payslip,
  status: "current" | "superseded"): Promise<string> {
  const issuedAt = deps.now().toISOString();
  const hash = bodyHash(p);
  const { kid, signature } = await signWithCompanyKey(tx, deps, c,
    sealMessage(c, p.id, hash, issuedAt));
  const token = formatToken(kid, c, p.id, signature);
  const s = await sealerFor(tx, deps, c, "payslip_seals");
  const done = await tx.query(`INSERT INTO payslip_seals (company_id,
      payslip_id, kid, issued_at, body_hash, token, status)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (payslip_id, kid) DO NOTHING RETURNING kid`,
  [c, p.id, kid, issuedAt, hash, s.seal("token", `${p.id}.${kid}`, token),
    status]);
  if (done.length === 0) return (await liveToken(tx, deps, c, p.id))!;
  return token;
}

/**
 * Tokens of many payslips from keys that are not revoked (a current
 * seal first, else the latest superseded one), decrypted.
 */
export async function liveTokens(tx: Db, deps: HandlerDeps, c: string,
  ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const rows = await tx.query<{ payslip_id: string; kid: string;
    token: string }>(
    `SELECT DISTINCT ON (s.payslip_id) s.payslip_id, s.kid, s.token
     FROM payslip_seals s JOIN verification_keys k
       ON k.company_id = s.company_id AND k.kid = s.kid
     WHERE s.company_id = $1 AND s.payslip_id = ANY ($2::uuid[])
       AND k.status <> 'revoked'
     ORDER BY s.payslip_id, (s.status = 'current') DESC,
       s.issued_at DESC`, [c, ids]);
  if (rows.length === 0) return new Map();
  const s = await sealerFor(tx, deps, c, "payslip_seals");
  return new Map(rows.map((r) => [r.payslip_id, s.open("token",
    `${r.payslip_id}.${r.kid}`, r.token)!]));
}

async function liveToken(tx: Db, deps: HandlerDeps, c: string,
  payslipId: string): Promise<string | null> {
  return (await liveTokens(tx, deps, c, [payslipId])).get(payslipId) ??
    null;
}

/** A seal for every current payslip of the run that has none live. */
export async function issueSeals(tx: Db, deps: HandlerDeps, c: string,
  runId: string, actorUserId: string): Promise<number> {
  const rows = await tx.query<{ id: string }>(`SELECT id FROM payslips
    WHERE company_id = $1 AND pay_run_id = $2 AND superseded_by IS NULL
    ORDER BY id`, [c, runId]);
  let count = 0;
  for (const r of rows) {
    if (await liveToken(tx, deps, c, r.id) !== null) continue;
    const slip = await loadSlip(tx, deps, c, r.id);
    await sealOne(tx, deps, c, slip!.payslip, "current");
    count += 1;
  }
  await ownerAudit(tx, { companyId: c, at: deps.now().toISOString(),
    actorUserId, action: "seal.issued", entityType: "pay-run",
    entityId: runId, data: { runId, count } });
  return count;
}

/**
 * The payslip's live token; with none (a revoked key), a new seal from
 * the active key. A payslip a correction replaced keeps answering
 * `superseded`: its new seal is born superseded.
 */
export async function ensureSeal(tx: Db, deps: HandlerDeps, c: string,
  p: Payslip): Promise<string> {
  const live = await liveToken(tx, deps, c, p.id);
  if (live !== null) return live;
  const [r] = await tx.query<{ superseded_by: string | null }>(
    "SELECT superseded_by FROM payslips WHERE company_id = $1 AND id = $2",
    [c, p.id]);
  return sealOne(tx, deps, c, p, r?.superseded_by == null ? "current"
    : "superseded");
}

const NOT_GENUINE: VerifyResult = { status: "not-genuine" };

interface SealRow { issued_at: string; body_hash: string; token: string;
  status: "current" | "superseded" }

async function check(tx: Db, deps: HandlerDeps, t: ParsedToken)
  : Promise<VerifyResult> {
  const c = t.companyId;
  const [key] = await tx.query<KeyRow>(`SELECT * FROM verification_keys
    WHERE company_id = $1 AND kid = $2`, [c, t.kid]);
  const [seal] = await tx.query<SealRow>(`SELECT * FROM payslip_seals
    WHERE company_id = $1 AND payslip_id = $2 AND kid = $3`,
  [c, t.payslipId, t.kid]);
  const slip = key && seal ? await loadSlip(tx, deps, c, t.payslipId) : null;
  if (!key || !seal || slip === null) return NOT_GENUINE;
  const hash = Buffer.from(bodyHash(slip.payslip));
  const stored = Buffer.from(seal.body_hash);
  if (hash.length !== stored.length || !timingSafeEqual(hash, stored)) {
    return NOT_GENUINE;
  }
  const ok = verify(null, sealMessage(c, t.payslipId, seal.body_hash,
    seal.issued_at), publicKeyObject(key.public_key), t.sig);
  if (!ok) return NOT_GENUINE;
  if (key.status === "revoked") {
    return { status: "revoked", statement: VERIFY_STATEMENT };
  }
  const [co] = await tx.query<{ name: string }>(
    "SELECT name FROM companies WHERE id = $1", [c]);
  const p = slip.payslip;
  return { status: seal.status === "superseded" ? "superseded" : "genuine",
    companyName: co?.name ?? "", employeeName: p.employeeName,
    period: p.period, gross: p.gross, net: p.net, issuedAt: seal.issued_at,
    statement: VERIFY_STATEMENT };
}

/**
 * POST /v1/verify/payslip (public). Every failure, whatever its cause
 * (bad format, unknown company or key, changed body, bad signature, a
 * database or decryption error), gives the same body. No audit.
 */
export async function verifyToken(ctx: ReqCtx<{ token: string }>)
  : Promise<VerifyResult> {
  const t = parseToken(ctx.body.token);
  if (t === null) return NOT_GENUINE;
  try {
    return await ctx.enter({ companyId: t.companyId, userId: null },
      (tx) => check(tx, ctx.deps, t));
  } catch {
    return NOT_GENUINE;
  }
}
