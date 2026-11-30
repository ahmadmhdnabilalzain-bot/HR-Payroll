import type { AccountCorrection } from "@payroll/contract";
import { appendAudit } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { listEmployees, sealerFor } from "../people/employees";
import {
  accountOf,
  fixable,
  uaeOnlyOf,
  stillMatches,
  withCorrections,
  type Account,
} from "./payee-account";
import { loadRun } from "./pay-runs";
import { currentFile, isUsable } from "./sif-chain";
import { openSnapshot } from "./snapshot";

/**
 * Account detail corrections on an approved pay run (LEDGER 24ac). The run
 * and its snapshot are never touched. One person asks, with the live
 * details of payees whose approved account is missing or fails the
 * check; a different owner signs off. The next file made for the run
 * lays the signed-off details over the snapshot.
 */
interface Row {
  id: string;
  pay_run_id: string;
  status: AccountCorrection["status"];
  requested_by: string;
  requested_at: string;
  decided_by: string | null;
  decided_at: string | null;
  details_enc: string;
  employee_count: number;
  still_blocked: number;
  written_by: Record<string, string | null>;
}

type Details = Record<string, Account>;
type IdCtx = ReqCtx<unknown, unknown, { id: string }>;
const TABLE = "pay_run_corrections";

const sealerOf = (tx: Db, deps: HandlerDeps, c: string) =>
  sealerFor(tx, deps, c, TABLE);

async function detailsOf(tx: Db, deps: HandlerDeps, c: string, r: Row):
  Promise<Map<string, Account>> {
  const s = await sealerOf(tx, deps, c);
  return new Map(Object.entries(JSON.parse(
    s.open("details_enc", r.id, r.details_enc)!) as Details));
}

async function toView(tx: Db, deps: HandlerDeps, c: string, r: Row):
  Promise<AccountCorrection> {
  return { id: r.id, payRunId: r.pay_run_id, status: r.status,
    requestedBy: r.requested_by, requestedAt: r.requested_at,
    decidedBy: r.decided_by, decidedAt: r.decided_at,
    employeeIds: [...(await detailsOf(tx, deps, c, r)).keys()].sort(),
    stillBlockedCount: r.still_blocked };
}

async function loadRow(tx: Db, c: string, id: string, lock = false):
  Promise<Row> {
  const [r] = await tx.query<Row>(`SELECT * FROM ${TABLE}
    WHERE company_id = $1 AND id = $2 ${lock ? "FOR UPDATE" : ""}`,
  [c, id]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

/**
 * The signed-off corrections of a run laid in order (a later one wins),
 * and how many there are. The count marks which file saw which.
 */
export async function signedOffAccounts(tx: Db, deps: HandlerDeps, c: string,
  runId: string): Promise<{ accounts: Map<string, Account>; count: number }> {
  const rows = await tx.query<Row>(`SELECT * FROM ${TABLE}
    WHERE company_id = $1 AND pay_run_id = $2 AND status = 'signed-off'
    ORDER BY decided_at, id`, [c, runId]);
  const accounts = new Map<string, Account>();
  for (const r of rows) {
    for (const [id, b] of await detailsOf(tx, deps, c, r)) accounts.set(id, b);
  }
  return { accounts, count: rows.length };
}

/**
 * Who last wrote each account (the audit actor of its latest update), by
 * employee; null when no update is on record (an older value).
 */
async function lastWriters(tx: Db, c: string, ids: string[]):
  Promise<Record<string, string | null>> {
  const rows = await tx.query<{ entity_id: string; actor: string | null }>(
    `SELECT DISTINCT ON (entity_id) entity_id, actor_user_id AS actor
     FROM audit_events WHERE company_id = $1
     AND action = 'employee.bank.updated' AND entity_id = ANY($2::uuid[])
     ORDER BY entity_id, seq DESC`, [c, ids]);
  const out: Record<string, string | null> = {};
  for (const id of ids) out[id] = rows.find((r) => r.entity_id === id)
    ?.actor ?? null;
  return out;
}

/** The one who wrote a corrected account cannot also decide on it. */
const wroteAny = (w: Record<string, string | null>, user: string) =>
  Object.values(w).includes(user);

/** Live account details by employee, read under a share lock. */
async function liveAccounts(tx: Db, deps: HandlerDeps, c: string):
  Promise<Map<string, Account | null>> {
  await tx.query(`SELECT id FROM employees WHERE company_id = $1
    ORDER BY id FOR SHARE`, [c]);
  return new Map((await listEmployees(tx, deps, c)).map((e) => [e.id,
    accountOf(e)]));
}

async function approvedRun(tx: Db, c: string, id: string) {
  const run = await loadRun(tx, c, id, true);
  if (run.status !== "approved") throw new ApiError("RUN_NOT_APPROVED");
  return run;
}

/** A usable file already exists: a correction would redirect its pay. */
async function refuseIfIssued(tx: Db, deps: HandlerDeps, c: string,
  runId: string): Promise<void> {
  const file = await currentFile(tx, c, runId);
  if (file !== null && await isUsable(tx, deps, c, file)) {
    throw new ApiError("CORRECTION_FILE_ISSUED");
  }
}

export async function requestAccountCorrection(ctx: IdCtx): Promise<Reply> {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await approvedRun(tx, c, ctx.params.id);
  const open = await tx.query(`SELECT 1 FROM ${TABLE} WHERE company_id = $1
    AND pay_run_id = $2 AND status = 'requested'`, [c, run.id]);
  if (open.length > 0) throw new ApiError("CORRECTION_PENDING");
  await refuseIfIssued(tx, deps, c, run.id);
  const snap = await openSnapshot(tx, deps, c, run.id, run.snapshot_enc);
  const effective = withCorrections(snap.employees,
    (await signedOffAccounts(tx, deps, c, run.id)).accounts);
  const { fixes, stillBlocked } = fixable(effective,
    await liveAccounts(tx, deps, c), uaeOnlyOf(snap.policy));
  if (fixes.size === 0) throw new ApiError("CORRECTION_NOTHING_TO_FIX");
  const writers = await lastWriters(tx, c, [...fixes.keys()]);
  if (wroteAny(writers, ctx.user!.id)) throw new ApiError("SOD_VIOLATION");
  const id = deps.newId();
  const at = deps.now().toISOString();
  const s = await sealerOf(tx, deps, c);
  await tx.query(`INSERT INTO ${TABLE} (id, company_id, pay_run_id, status,
      requested_by, requested_at, details_enc, employee_count, still_blocked,
      written_by)
    VALUES ($1, $2, $3, 'requested', $4, $5, $6, $7, $8, $9)`,
  [id, c, run.id, ctx.user!.id, at, s.seal("details_enc", id,
    JSON.stringify(Object.fromEntries(fixes))), fixes.size, stillBlocked,
    JSON.stringify(writers)]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: "pay-run.account-correction.requested",
    entityType: "pay-run-correction", entityId: id,
    data: { count: fixes.size, year: run.year, month: run.month } });
  return new Reply(201, await toView(tx, deps, c, await loadRow(tx, c, id)));
}

export async function listAccountCorrections(ctx: IdCtx) {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const run = await loadRun(tx, c, ctx.params.id);
  const rows = await tx.query<Row>(`SELECT * FROM ${TABLE}
    WHERE company_id = $1 AND pay_run_id = $2
    ORDER BY requested_at DESC, id`, [c, run.id]);
  const items: AccountCorrection[] = [];
  for (const r of rows) items.push(await toView(tx, deps, c, r));
  return { items };
}

async function openCorrection(tx: Db, c: string, id: string) {
  const r = await loadRow(tx, c, id, true);
  if (r.status !== "requested") throw new ApiError("CORRECTION_NOT_OPEN");
  return r;
}

async function decide(ctx: IdCtx, status: "signed-off" | "declined") {
  const { tx, deps } = ctx;
  const c = ctx.tenant!.companyId;
  const r = await openCorrection(tx, c, ctx.params.id);
  const run = await approvedRun(tx, c, r.pay_run_id);
  if (status === "signed-off") {
    if (r.requested_by === ctx.user!.id || wroteAny(r.written_by,
      ctx.user!.id)) throw new ApiError("SOD_VIOLATION");
    await refuseIfIssued(tx, deps, c, run.id);
    // The details asked for must still be what is stored: a swap after
    // the request is not signed off. Decline and ask again.
    if (!stillMatches(await detailsOf(tx, deps, c, r),
      await liveAccounts(tx, deps, c))) {
      throw new ApiError("CORRECTION_INPUTS_CHANGED");
    }
  }
  const at = deps.now().toISOString();
  await tx.query(`UPDATE ${TABLE} SET status = $3, decided_by = $4,
    decided_at = $5 WHERE company_id = $1 AND id = $2`,
  [c, r.id, status, ctx.user!.id, at]);
  await appendAudit(tx, { companyId: c, at, actorUserId: ctx.user!.id,
    action: `pay-run.account-correction.${status}`,
    entityType: "pay-run-correction", entityId: r.id,
    data: { count: r.employee_count, year: run.year, month: run.month } });
  return toView(tx, deps, c, await loadRow(tx, c, r.id));
}

export const signOffAccountCorrection = (ctx: IdCtx) =>
  decide(ctx, "signed-off");
export const declineAccountCorrection = (ctx: IdCtx) =>
  decide(ctx, "declined");
