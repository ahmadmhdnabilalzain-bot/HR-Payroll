import type {
  ActionItem,
  ActionItemConfirm,
  ActionItemUpdate,
} from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { createTasks, isActiveMember } from "../tasks/tasks";
import { dubaiDate } from "../time/dubai";
import { requireAccess, type Access } from "./access";
import { audit } from "./meetings";
import { itemView, type ItemRow } from "./summary-rows";
import { meetingSealer } from "./view";

async function item(ctx: ReqCtx, a: Access, itemId: string, lock = false)
  : Promise<ItemRow> {
  const [r] = await ctx.tx.query<ItemRow>(
    `SELECT * FROM meeting_action_items WHERE company_id = $1
     AND meeting_id = $2 AND id = $3 ${lock ? "FOR UPDATE" : ""}`,
    [a.meeting.company_id, a.meeting.id, itemId]);
  if (r === undefined) throw new ApiError("NOT_FOUND");
  return r;
}

/** A participant of the meeting, not removed, still a member. */
async function assertAssignee(ctx: ReqCtx, a: Access, userId: string)
  : Promise<void> {
  const c = a.meeting.company_id;
  const [p] = await ctx.tx.query<{ status: string }>(
    `SELECT status FROM meeting_participants WHERE company_id = $1
     AND meeting_id = $2 AND user_id = $3`, [c, a.meeting.id, userId]);
  if (p === undefined || p.status === "removed" ||
    !await isActiveMember(ctx.tx, c, userId)) {
    throw new ApiError("ASSIGNEE_NOT_PARTICIPANT");
  }
}

function assertDue(ctx: ReqCtx, due: string | null | undefined): void {
  if (due !== undefined && due !== null && due < dubaiDate(ctx.deps.now())) {
    throw new ApiError("DUE_DATE_IN_PAST");
  }
}

async function view(ctx: ReqCtx, a: Access, itemId: string)
  : Promise<ActionItem> {
  const s = await meetingSealer(ctx.tx, ctx.deps, a.meeting.company_id);
  return itemView(s, await item(ctx, a, itemId));
}

/** Organiser only; proposals only; never creates a task. */
export async function updateItem(ctx: ReqCtx<ActionItemUpdate>,
  id: string, itemId: string): Promise<ActionItem> {
  const a = await requireAccess(ctx, id, { organiser: true, lock: true });
  const r = await item(ctx, a, itemId, true);
  if (r.status !== "proposed") throw new ApiError("ITEM_NOT_PROPOSED");
  const b = ctx.body;
  if (b.assigneeUserId) await assertAssignee(ctx, a, b.assigneeUserId);
  assertDue(ctx, b.dueDate);
  const s = await meetingSealer(ctx.tx, ctx.deps, a.meeting.company_id);
  await ctx.tx.query(
    `UPDATE meeting_action_items SET edited = true,
       text_enc = coalesce($3, text_enc),
       assignee_user_id = CASE WHEN $4 THEN $5::uuid
         ELSE assignee_user_id END,
       due_date = CASE WHEN $6 THEN $7::date ELSE due_date END
     WHERE company_id = $1 AND id = $2`,
    [a.meeting.company_id, itemId, b.text === undefined ? null
      : s.seal("meeting_action_items", "text", itemId, b.text),
    b.assigneeUserId !== undefined, b.assigneeUserId ?? null,
    b.dueDate !== undefined, b.dueDate ?? null]);
  await audit(ctx, "meeting.item-edited", id,
    { changed: Object.keys(b).sort() });
  return view(ctx, a, itemId);
}

/** The fixed task text (Ruling 17): no quote, title or transcript. */
export function taskDescription(meetingStart: string, startMs: number)
  : string {
  const s = Math.floor(startMs / 1000);
  const mmss = `${String(Math.floor(s / 60)).padStart(2, "0")}:` +
    String(s % 60).padStart(2, "0");
  return `Action item confirmed from a meeting on ` +
    `${dubaiDate(new Date(meetingStart))} at ${mmss} of the recording. ` +
    "Open the meeting to see the words it came from.";
}

/**
 * The organiser may assign any participant; anyone else may only
 * claim it for themselves. The claim is one conditional UPDATE, so a
 * second confirm (at the same moment too) gets 409 and no task.
 */
export async function confirmItem(ctx: ReqCtx<ActionItemConfirm>,
  id: string, itemId: string): Promise<ActionItem> {
  const a = await requireAccess(ctx, id);
  const b = ctx.body;
  const me = ctx.user!.id;
  if (a.meeting.organiser_user_id !== me && b.assigneeUserId !== me) {
    throw new ApiError("FORBIDDEN");
  }
  await assertAssignee(ctx, a, b.assigneeUserId);
  assertDue(ctx, b.dueDate);
  const c = a.meeting.company_id;
  const s = await meetingSealer(ctx.tx, ctx.deps, c);
  const [r] = await ctx.tx.query<ItemRow>(
    `UPDATE meeting_action_items SET status = 'confirmed',
       assignee_user_id = $3, due_date = $4::date, decided_by = $5,
       decided_at = $6, text_enc = coalesce($7, text_enc),
       edited = edited OR $7 IS NOT NULL
     WHERE company_id = $1 AND id = $2 AND meeting_id = $8
       AND status = 'proposed' RETURNING *`,
    [c, itemId, b.assigneeUserId, b.dueDate ?? null, me,
      ctx.deps.now().toISOString(), b.text === undefined ? null
        : s.seal("meeting_action_items", "text", itemId, b.text), id]);
  if (r === undefined) {
    await item(ctx, a, itemId);
    throw new ApiError("ITEM_NOT_PROPOSED");
  }
  const [task] = await createTasks(ctx.tx, ctx.deps, c, me, [{
    title: itemView(s, r).text.slice(0, 200),
    description: taskDescription(a.meeting.starts_at, r.start_ms),
    assigneeUserId: b.assigneeUserId, assigneeRole: null,
    dueDate: b.dueDate ?? null, employeeId: null,
    flow: { type: "meeting", id }, source: "meeting-action", rule: null,
    checklist: [] }]);
  await ctx.tx.query("UPDATE meeting_action_items SET task_id = $3 " +
    "WHERE company_id = $1 AND id = $2", [c, itemId, task!.id]);
  await audit(ctx, "meeting.item-confirmed", id, { taskId: task!.id });
  return view(ctx, a, itemId);
}

/** Organiser only; proposals only. */
export async function rejectItem(ctx: ReqCtx, id: string, itemId: string)
  : Promise<ActionItem> {
  const a = await requireAccess(ctx, id, { organiser: true, lock: true });
  const r = await ctx.tx.query(
    `UPDATE meeting_action_items SET status = 'rejected', decided_by = $3,
       decided_at = $4 WHERE company_id = $1 AND id = $2
       AND meeting_id = $5 AND status = 'proposed' RETURNING id`,
    [a.meeting.company_id, itemId, ctx.user!.id,
      ctx.deps.now().toISOString(), id]);
  if (r.length === 0) {
    await item(ctx, a, itemId);
    throw new ApiError("ITEM_NOT_PROPOSED");
  }
  await audit(ctx, "meeting.item-rejected", id);
  return view(ctx, a, itemId);
}
