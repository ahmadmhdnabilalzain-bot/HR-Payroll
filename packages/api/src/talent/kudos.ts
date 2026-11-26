import type { Kudos, KudosCreate, KudosHide } from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { co, found, isPayroll, nowIso, today, type IdCtx } from "./ctx";
import { people, personRefs } from "./people";
import { getTalentSettings } from "./settings";

interface Row { id: string; author_user_id: string; author_name: string;
  author_employee_id: string | null; message: string; value: string | null;
  status: "visible" | "hidden"; hidden_reason: string | null;
  created_at: string }

const SELECT = `SELECT k.*, u.display_name AS author_name FROM kudos k
  JOIN users u ON u.id = k.author_user_id WHERE k.company_id = $1`;

async function toKudos(ctx: ReqCtx, rows: Row[]): Promise<Kudos[]> {
  const ids = rows.map((r) => r.id);
  const rec = ids.length === 0 ? [] : await ctx.tx.query<{ kudos_id: string;
    employee_id: string }>(`SELECT kudos_id, employee_id FROM
    kudos_recipients WHERE company_id = $1 AND kudos_id = ANY($2::uuid[])
    ORDER BY employee_id`, [co(ctx), ids]);
  const refs = await personRefs(ctx.tx, co(ctx),
    rec.map((r) => r.employee_id));
  return rows.map((r) => ({ id: r.id, author: { userId: r.author_user_id,
    name: r.author_name, employeeId: r.author_employee_id },
    recipients: rec.filter((x) => x.kudos_id === r.id)
      .map((x) => refs.get(x.employee_id)!),
    message: r.message, value: r.value,
    createdAt: isoTimestamp(r.created_at), status: r.status,
    hiddenReason: isPayroll(ctx) ? r.hidden_reason : null }));
}

/** Recipients: current colleagues, never the author. */
async function checkRecipients(ctx: ReqCtx, ids: string[]) {
  if (ctx.tenant!.employeeId !== null &&
    ids.includes(ctx.tenant!.employeeId)) throw new ApiError("KUDOS_SELF");
  const active = new Set((await people(ctx.tx, co(ctx), today(ctx)))
    .filter((p) => p.active && p.joiningDate <= today(ctx))
    .map((p) => p.employeeId));
  const bad = ids.filter((i) => !active.has(i));
  if (bad.length > 0) {
    throw new ApiError("KUDOS_RECIPIENT_INVALID", undefined,
      { employeeIds: bad });
  }
}

export async function postKudos(ctx: ReqCtx<KudosCreate>) {
  const b = ctx.body;
  await checkRecipients(ctx, b.recipientEmployeeIds);
  if (b.value !== undefined &&
    !(await getTalentSettings(ctx.tx, co(ctx))).companyValues
      .includes(b.value)) throw new ApiError("KUDOS_VALUE_UNKNOWN");
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO kudos (id, company_id, author_user_id, author_employee_id,
       message, value, status, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'visible', $7)`,
    [id, co(ctx), ctx.user!.id, ctx.tenant!.employeeId, b.message,
      b.value ?? null, nowIso(ctx)]);
  for (const e of b.recipientEmployeeIds) {
    await ctx.tx.query(`INSERT INTO kudos_recipients (company_id, kudos_id,
      employee_id) VALUES ($1, $2, $3)`, [co(ctx), id, e]);
  }
  await audit(ctx, "kudos.posted", "kudos", id, {
    recipientCount: b.recipientEmployeeIds.length,
    withValue: b.value !== undefined });
  return (await toKudos(ctx, await rowsWhere(ctx, "AND k.id = $2", [id])))[0]!;
}

async function rowsWhere(ctx: ReqCtx, where: string, args: unknown[]) {
  return ctx.tx.query<Row>(`${SELECT} ${where}`, [co(ctx), ...args]);
}

type FeedQ = { recipientEmployeeId?: string; cursor?: string;
  limit?: number };

/** Newest first by (createdAt, id); hidden only for owner and hr. */
export async function kudosFeed(ctx: ReqCtx<unknown, FeedQ>) {
  const q = ctx.query;
  const limit = q.limit ?? 20;
  const args: unknown[] = [];
  // $1 is the company; each pushed value is the next placeholder.
  const p = (v: unknown) => {
    args.push(v);
    return `$${args.length + 1}`;
  };
  let where = isPayroll(ctx) ? "" : " AND k.status = 'visible'";
  if (q.cursor !== undefined) {
    const [at, id] = q.cursor.split("|");
    where += ` AND (k.created_at, k.id) < (${p(at)}::timestamptz,
      ${p(id)}::uuid)`;
  }
  if (q.recipientEmployeeId !== undefined) {
    where += ` AND EXISTS (SELECT 1 FROM kudos_recipients r WHERE
      r.company_id = k.company_id AND r.kudos_id = k.id AND
      r.employee_id = ${p(q.recipientEmployeeId)})`;
  }
  const rows = await rowsWhere(ctx, `${where}
    ORDER BY k.created_at DESC, k.id DESC LIMIT ${p(limit + 1)}`, args);
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return { items: await toKudos(ctx, page),
    nextCursor: rows.length > limit && last !== undefined
      ? `${isoTimestamp(last.created_at)}|${last.id}` : null };
}

export async function hideKudos(ctx: IdCtx<KudosHide>) {
  const [r] = await rowsWhere(ctx, "AND k.id = $2", [ctx.params.id]);
  found(r);
  await ctx.tx.query(
    `UPDATE kudos SET status = 'hidden', hidden_by = $3, hidden_reason = $4
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), ctx.params.id, ctx.user!.id, ctx.body.reason]);
  await audit(ctx, "kudos.hidden", "kudos", ctx.params.id);
  return (await toKudos(ctx, await rowsWhere(ctx, "AND k.id = $2",
    [ctx.params.id])))[0]!;
}
