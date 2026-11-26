import {
  POLICY_ACK_NOTE,
  type AckDueItem,
  type LibraryDocument,
  type PolicyAckOverview,
} from "@payroll/contract";
import { addDays } from "@payroll/engine";
import { isoTimestamp } from "../db/db";
import { fileRefs } from "../files/files";
import type { ReqCtx } from "../http/context";
import { listLibrary } from "../library/library";
import { receiptReport } from "../library/receipts";
import { toReceipt, visibleLib, type LibVersionRow } from "../library/view";
import { dubaiDate } from "../time/dubai";
import { co, isPayroll, today, type IdCtx } from "./ctx";
import { people } from "./people";
import { getTalentSettings } from "./settings";

/** The due date: publication's Dubai date plus the company's days. */
export function ackDueDate(publishedAt: string, dueDays: number): string {
  // Parses a stored timestamp; reads no clock.
  return addDays(dubaiDate(new Date(publishedAt)), dueDays);
}

/** Plan 7's library list, audience applied (Ruling 30 export). */
export async function listLibraryDocuments(ctx: ReqCtx)
  : Promise<LibraryDocument[]> {
  return (await listLibrary(ctx)).items;
}

/** Plan 7's document if the caller may see it, else null. */
export async function visibleLibraryDocument(ctx: ReqCtx, id: string) {
  try {
    const d = await visibleLib(ctx, id);
    return { id: d.id, title: d.title, category: d.category,
      audience: d.audience };
  } catch {
    return null;
  }
}

interface RecRow { version_id: string; user_id: string;
  viewed_at: string | null; acknowledged_at: string | null }

/** Every version, newest first; counts for owner and hr only. */
export async function listVersions(ctx: IdCtx) {
  const d = await visibleLib(ctx, ctx.params.id);
  const vs = await ctx.tx.query<LibVersionRow>(
    `SELECT * FROM library_versions WHERE company_id = $1
     AND document_id = $2 ORDER BY version DESC`, [co(ctx), d.id]);
  const recs = await ctx.tx.query<RecRow>(
    `SELECT version_id, user_id, viewed_at, acknowledged_at
     FROM library_receipts WHERE company_id = $1
     AND version_id = ANY($2::uuid[])`, [co(ctx), vs.map((v) => v.id)]);
  const refs = await fileRefs(ctx, vs.map((v) => v.file_id));
  return { items: vs.map((v, i) => {
    const mine = recs.find((r) => r.version_id === v.id &&
      r.user_id === ctx.user!.id);
    const on = recs.filter((r) => r.version_id === v.id);
    return { id: v.id, version: v.version, file: refs.get(v.file_id)!,
      note: v.note, requiresAck: v.requires_ack,
      publishedBy: v.published_by,
      publishedAt: isoTimestamp(v.published_at), current: i === 0,
      myReceipt: mine === undefined ? null : toReceipt(v.id, mine),
      counts: !isPayroll(ctx) ? null : {
        acknowledged: on.filter((r) => r.acknowledged_at !== null).length,
        viewed: on.filter((r) => r.acknowledged_at === null &&
          r.viewed_at !== null).length } };
  }) };
}

type Dept = { id: string | null; name: string };

async function departmentsOf(ctx: ReqCtx): Promise<Map<string, Dept>> {
  const ps = await people(ctx.tx, co(ctx), today(ctx));
  return new Map(ps.map((p) => [p.employeeId, { id: p.departmentId,
    name: p.departmentName ?? "No department" }]));
}

function groups(rows: { employeeId: string; status: string }[],
  depts: Map<string, Dept>) {
  const out = new Map<string, { departmentId: string | null; name: string;
    acknowledged: number; outstanding: number }>();
  for (const r of rows) {
    const d = depts.get(r.employeeId) ?? { id: null, name: "No department" };
    const key = d.id ?? "";
    const g = out.get(key) ?? { departmentId: d.id, name: d.name,
      acknowledged: 0, outstanding: 0 };
    if (r.status === "acknowledged") g.acknowledged++;
    else g.outstanding++;
    out.set(key, g);
  }
  return [...out.values()].sort((a, b) => (a.departmentId === null ? 1 : 0)
    - (b.departmentId === null ? 1 : 0) || a.name.localeCompare(b.name, "en"));
}

/** Documents whose current version asks for acknowledgement. */
export async function policyAckOverview(ctx: ReqCtx<unknown,
  { departmentId?: string }>): Promise<PolicyAckOverview> {
  const due = (await getTalentSettings(ctx.tx, co(ctx))).policyAckDueDays;
  const now = today(ctx);
  const depts = await departmentsOf(ctx);
  const documents = [];
  for (const d of await listLibraryDocuments(ctx)) {
    if (!d.current.requiresAck) continue;
    const rep = await receiptReport({ ...ctx, params: { id: d.id } });
    const rows = rep.rows.filter((r) => ctx.query.departmentId ===
      undefined || depts.get(r.employeeId)?.id === ctx.query.departmentId);
    const n = (s: string) => rows.filter((r) => r.status === s).length;
    const dueDate = ackDueDate(d.current.publishedAt, due);
    const counts = { acknowledged: n("acknowledged"), viewed: n("viewed"),
      pending: n("pending") };
    documents.push({ documentId: d.id, title: d.title,
      category: d.category, versionId: d.current.id,
      version: d.current.version, publishedAt: d.current.publishedAt,
      dueDate, counts, overdue: now > dueDate
        ? counts.viewed + counts.pending : 0,
      byDepartment: groups(rows, depts) });
  }
  return { asOf: now, dueDays: due, documents, note: POLICY_ACK_NOTE };
}

/** The caller's documents still to acknowledge, by due date. */
export async function myAcknowledgementsDue(ctx: ReqCtx)
  : Promise<{ items: AckDueItem[] }> {
  const due = (await getTalentSettings(ctx.tx, co(ctx))).policyAckDueDays;
  const now = today(ctx);
  const items = (await listLibraryDocuments(ctx)).filter((d) =>
    d.current.requiresAck && d.myReceipt?.acknowledgedAt == null)
    .map((d) => {
      const dueDate = ackDueDate(d.current.publishedAt, due);
      return { documentId: d.id, title: d.title, versionId: d.current.id,
        version: d.current.version, publishedAt: d.current.publishedAt,
        dueDate, overdue: now > dueDate };
    });
  items.sort((a, b) => a.dueDate < b.dueDate ? -1
    : a.dueDate > b.dueDate ? 1 : 0);
  return { items };
}
