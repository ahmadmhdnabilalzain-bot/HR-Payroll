/**
 * Removal on request (LEDGER 24dc, 24dn). A client policy setting,
 * `retention.removalOnRequest`, OFF unless the client set it: while it
 * is off a request and a decision are refused. HR (or the owner) signs
 * a request off or declines it; a sign off carries the engine's report
 * of what removal changes, as codes and counts. The report is built
 * from the person's record in memory and never keeps a value of it.
 * This records the decision; the retention run is what removes stored
 * records, and it is not part of this route.
 */
import type {
  PrivacyRemovalCreate,
  PrivacyRemovalDecide,
} from "@payroll/contract";
import {
  anonymisePerson,
  type PersonRecord,
  type RemovalReport,
  type RetentionSetting,
} from "@payroll/engine";
import { auditFor } from "../audit/hr-audit";
import type { Db } from "../db/db";
import { Reply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { readServed } from "../tenant/read";

/** Months pay and legal records are kept: the product default. */
const RETENTION: RetentionSetting = { payMonths: 60, legalMonths: 60 };

const co = (ctx: ReqCtx): string => ctx.tenant!.companyId;
const decides = (ctx: ReqCtx): boolean =>
  ctx.tenant!.role === "owner" || ctx.tenant!.role === "hr";

/** The client's policy: the tenant setting, off when never set. */
async function policyOn(ctx: ReqCtx): Promise<boolean> {
  const own = ctx.deps.removalPolicy;
  if (own !== undefined) return own(ctx.tx, co(ctx));
  const s = await readServed(ctx.tx, co(ctx));
  return s.config.retention.removalOnRequest ?? false;
}

export async function getSettings(ctx: ReqCtx) {
  return { removalOnRequest: await policyOn(ctx) };
}

interface Row {
  id: string; employee_id: string; reason: string; raised_by: string;
  raised_at: string; verdict: "sign" | "decline" | null;
  report: RemovalReport | null; decided_by: string | null;
  decided_at: string | null;
}

const SELECT = `SELECT r.id, r.employee_id, r.reason, r.raised_by,
    r.raised_at, d.verdict, d.report, d.decided_by, d.decided_at
  FROM privacy_removal_requests r
  LEFT JOIN privacy_removal_decisions d ON d.request_id = r.id`;

const view = (r: Row) => ({ id: r.id, employeeId: r.employee_id,
  reason: r.reason, status: r.verdict === null ? "open"
    : r.verdict === "sign" ? "signed" : "declined",
  raisedBy: r.raised_by, raisedAt: r.raised_at, decidedBy: r.decided_by,
  decidedAt: r.decided_at, report: r.report });

async function one(tx: Db, company: string, id: string)
  : Promise<Row | undefined> {
  const [r] = await tx.query<Row>(
    `${SELECT} WHERE r.company_id = $1 AND r.id = $2`, [company, id]);
  return r;
}

/** HR and the owner see every request; anyone else sees their own. */
export async function listRemovals(ctx: ReqCtx) {
  const own = ctx.tenant!.employeeId;
  if (!decides(ctx) && own === null) return { items: [] };
  const rows = await ctx.tx.query<Row>(
    `${SELECT} WHERE r.company_id = $1 AND ($2::uuid IS NULL OR
       r.employee_id = $2) ORDER BY r.raised_at DESC, r.id DESC`,
    [co(ctx), decides(ctx) ? null : own]);
  return { items: rows.map(view) };
}

/**
 * Raises a request. A person raises one for themselves; HR and the
 * owner for anyone in the company. A second request while one is open
 * returns the open one.
 */
export async function createRemoval(ctx: ReqCtx<PrivacyRemovalCreate>) {
  if (!(await policyOn(ctx))) throw new ApiError("PRIVACY_REMOVAL_OFF");
  const company = co(ctx);
  const { employeeId, reason } = ctx.body;
  if (!decides(ctx) && ctx.tenant!.employeeId !== employeeId) {
    throw new ApiError("FORBIDDEN");
  }
  const [emp] = await ctx.tx.query<{ id: string }>(
    "SELECT id FROM employees WHERE id = $1 AND company_id = $2",
    [employeeId, company]);
  if (emp === undefined) throw new ApiError("NOT_FOUND");
  const [open] = await ctx.tx.query<{ id: string }>(
    `SELECT r.id FROM privacy_removal_requests r
     LEFT JOIN privacy_removal_decisions d ON d.request_id = r.id
     WHERE r.company_id = $1 AND r.employee_id = $2 AND d.request_id IS
       NULL ORDER BY r.raised_at, r.id LIMIT 1`, [company, employeeId]);
  if (open !== undefined) {
    return new Reply(200, view((await one(ctx.tx, company, open.id))!));
  }
  const id = ctx.deps.newId();
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO privacy_removal_requests (id, company_id, employee_id,
       reason, raised_by, raised_at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, company, employeeId, reason, ctx.user!.id, at]);
  await auditFor(ctx, "privacy_removal", "privacy.removal.raised", id,
    { employeeId, removalReason: reason });
  return view((await one(ctx.tx, company, id))!);
}

/** The engine's report for a person; no value of theirs is kept. */
async function reportFor(ctx: ReqCtx, employeeId: string)
  : Promise<RemovalReport> {
  const [e] = await ctx.tx.query<{ number: string; full_name: string;
    full_name_ar: string | null; email: string | null }>(
    `SELECT number, full_name, full_name_ar, email FROM employees
     WHERE id = $1 AND company_id = $2`, [employeeId, co(ctx)]);
  if (e === undefined) throw new ApiError("NOT_FOUND");
  const person: PersonRecord = { id: employeeId, number: e.number,
    personal: { name: e.full_name, nameAr: e.full_name_ar, email: e.email,
      phone: null, address: null, emiratesId: null, passport: null,
      iban: null, photo: null, notes: null }, leftOn: null, pay: [],
    legal: [], health: [], freeText: [], audit: [], anonymisedAs: null };
  const day = ctx.deps.now().toISOString().slice(0, 10);
  return anonymisePerson(person, RETENTION, day).report;
}

/** Signs a request off or declines it. HR never decides their own. */
export async function decideRemoval(ctx: ReqCtx<PrivacyRemovalDecide,
  unknown, { id: string }>) {
  if (!(await policyOn(ctx))) throw new ApiError("PRIVACY_REMOVAL_OFF");
  const company = co(ctx);
  const was = await one(ctx.tx, company, ctx.params.id);
  if (was === undefined) throw new ApiError("NOT_FOUND");
  if (ctx.tenant!.employeeId === was.employee_id) {
    throw new ApiError("FORBIDDEN");
  }
  if (was.verdict !== null) {
    if (was.verdict === ctx.body.verdict) {
      return new Reply(200, view(was));
    }
    throw new ApiError("PRIVACY_REMOVAL_DECIDED");
  }
  const { verdict } = ctx.body;
  const report = verdict === "sign"
    ? await reportFor(ctx, was.employee_id) : null;
  const at = ctx.deps.now().toISOString();
  await ctx.tx.query(
    `INSERT INTO privacy_removal_decisions (request_id, company_id,
       verdict, report, decided_by, decided_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [was.id, company, verdict, report === null ? null
      : JSON.stringify(report), ctx.user!.id, at]);
  await auditFor(ctx, "privacy_removal", "privacy.removal.decided", was.id,
    { employeeId: was.employee_id, removalVerdict: verdict });
  return view((await one(ctx.tx, company, was.id))!);
}
