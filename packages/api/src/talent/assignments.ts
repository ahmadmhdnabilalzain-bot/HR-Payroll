import type {
  AssignmentStatus,
  TrainingAssignment,
  TrainingAssignmentsCreate,
  TrainingAssignmentUpdate,
} from "@payroll/contract";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { employeeInScope } from "../people/employee-scope";
import { audit } from "./audit";
import { co, found, isPayroll, nowIso, today, type IdCtx } from "./ctx";
import { loadCourse } from "./courses";
import { managers, seesEmployee } from "./okr-access";
import { personRefs } from "./people";

interface Row { id: string; course_id: string; course_title: string;
  employee_id: string; status: AssignmentStatus; due_date: unknown;
  completed_on: unknown; self_reported: boolean; verified_by: string | null;
  verified_at: string | null; assigned_by: string; assigned_at: string;
  waived_reason: string | null }

const dateOf = (v: unknown) => v === null ? null : v instanceof Date
  ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);

const SELECT = `SELECT a.*, c.title AS course_title
  FROM training_assignments a JOIN courses c
    ON c.company_id = a.company_id AND c.id = a.course_id
  WHERE a.company_id = $1`;

async function toAssignments(ctx: ReqCtx, rows: Row[])
  : Promise<TrainingAssignment[]> {
  const refs = await personRefs(ctx.tx, co(ctx),
    rows.map((r) => r.employee_id));
  const now = today(ctx);
  return rows.map((r) => {
    const due = dateOf(r.due_date);
    return { id: r.id, courseId: r.course_id, courseTitle: r.course_title,
      employee: refs.get(r.employee_id)!, status: r.status, dueDate: due,
      overdue: (r.status === "assigned" || r.status === "in-progress") &&
        due !== null && due < now,
      completedOn: dateOf(r.completed_on), selfReported: r.self_reported,
      verifiedBy: r.verified_by, verifiedAt: r.verified_at === null ? null
        : isoTimestamp(r.verified_at), assignedBy: r.assigned_by,
      assignedAt: isoTimestamp(r.assigned_at),
      waivedReason: r.waived_reason };
  });
}

/** Every assignment row of the company (compliance input). */
export async function assignmentRows(ctx: ReqCtx) {
  return ctx.tx.query<Row>(`${SELECT} ORDER BY a.assigned_at, a.id`,
    [co(ctx)]);
}

type ListQ = { employeeId?: string; courseId?: string;
  status?: AssignmentStatus };

export async function listAssignments(ctx: ReqCtx<unknown, ListQ>) {
  const q = ctx.query;
  const m = await managers(ctx);
  const rows = (await assignmentRows(ctx)).filter((r) =>
    seesEmployee(ctx, m, r.employee_id) &&
    (q.employeeId === undefined || r.employee_id === q.employeeId) &&
    (q.courseId === undefined || r.course_id === q.courseId) &&
    (q.status === undefined || r.status === q.status));
  return { items: await toAssignments(ctx, rows) };
}

/** A manager assigns to self and direct reports only (others 404). */
async function assignable(ctx: ReqCtx, employeeId: string) {
  const ref = await employeeInScope(ctx.tx, co(ctx), ctx.tenant!,
    employeeId);
  if (ctx.tenant!.role === "employee") throw new ApiError("FORBIDDEN");
  return ref;
}

export async function createAssignments(
  ctx: ReqCtx<TrainingAssignmentsCreate>) {
  const b = ctx.body;
  const course = await loadCourse(ctx.tx, co(ctx), b.courseId);
  if (course.status !== "active") throw new ApiError("COURSE_RETIRED");
  for (const e of b.employeeIds) await assignable(ctx, e);
  const made: string[] = [];
  const skipped: { employeeId: string;
    reason: "open-assignment-exists" }[] = [];
  for (const e of b.employeeIds) {
    const id = ctx.deps.newId();
    const r = await ctx.tx.query(
      `INSERT INTO training_assignments (id, company_id, course_id,
         employee_id, status, due_date, assigned_by, assigned_at)
       VALUES ($1, $2, $3, $4, 'assigned', $5, $6, $7)
       ON CONFLICT DO NOTHING RETURNING id`,
      [id, co(ctx), course.id, e, b.dueDate ?? null, ctx.user!.id,
        nowIso(ctx)]);
    if (r.length > 0) made.push(id);
    else skipped.push({ employeeId: e, reason: "open-assignment-exists" });
  }
  await audit(ctx, "training.assignment.created", "course", course.id,
    { courseId: course.id, count: made.length });
  const rows = (await assignmentRows(ctx)).filter((r) => made.includes(r.id));
  return { created: await toAssignments(ctx, rows), skipped };
}

const NEXT: Record<AssignmentStatus, AssignmentStatus[]> = {
  "assigned": ["in-progress", "completed", "waived", "cancelled"],
  "in-progress": ["assigned", "completed", "waived", "cancelled"],
  "completed": ["in-progress"],
  "waived": [],
  "cancelled": [],
};

export async function updateAssignment(ctx: IdCtx<TrainingAssignmentUpdate>) {
  const [r] = await ctx.tx.query<Row>(`${SELECT} AND a.id = $2`,
    [co(ctx), ctx.params.id]);
  const a = found(r);
  const m = await managers(ctx);
  if (!seesEmployee(ctx, m, a.employee_id)) throw new ApiError("NOT_FOUND");
  const me = ctx.tenant!.employeeId;
  const subject = me !== null && me === a.employee_id;
  const assigner = isPayroll(ctx) || (ctx.tenant!.role === "manager" &&
    me !== null && (subject || m.get(a.employee_id) === me));
  const b = ctx.body;
  if (b.verify === true && !isPayroll(ctx)) throw new ApiError("FORBIDDEN");
  if (b.dueDate !== undefined && !assigner) throw new ApiError("FORBIDDEN");
  if (b.status !== undefined && b.status !== a.status) {
    await transition(ctx, a, b, { subject, assigner });
  }
  if (b.dueDate !== undefined) {
    await ctx.tx.query(`UPDATE training_assignments SET due_date = $3
      WHERE company_id = $1 AND id = $2`, [co(ctx), a.id, b.dueDate]);
  }
  if (b.verify === true) {
    await ctx.tx.query(`UPDATE training_assignments SET verified_by = $3,
      verified_at = $4 WHERE company_id = $1 AND id = $2`,
    [co(ctx), a.id, ctx.user!.id, nowIso(ctx)]);
  }
  const [out] = await ctx.tx.query<Row>(`${SELECT} AND a.id = $2`,
    [co(ctx), a.id]);
  return (await toAssignments(ctx, [out!]))[0]!;
}

async function transition(ctx: ReqCtx, a: Row, b: TrainingAssignmentUpdate,
  who: { subject: boolean; assigner: boolean }) {
  const to = b.status!;
  if (!NEXT[a.status].includes(to)) {
    throw new ApiError("ASSIGNMENT_TRANSITION");
  }
  const payroll = isPayroll(ctx);
  const ok = payroll ||
    (who.subject && (to === "in-progress" || to === "completed") &&
      a.status !== "completed") ||
    (who.assigner && to === "cancelled");
  if (!ok) throw new ApiError("FORBIDDEN");
  if (to === "waived" && b.waivedReason === undefined) {
    throw new ApiError("VALIDATION_FAILED", undefined,
      { fields: ["body.waivedReason"] });
  }
  if (to === "completed") {
    if (b.completedOn === undefined) {
      throw new ApiError("VALIDATION_FAILED", undefined,
        { fields: ["body.completedOn"] });
    }
    if (b.completedOn > today(ctx)) {
      throw new ApiError("COMPLETION_IN_FUTURE");
    }
  }
  await ctx.tx.query(
    `UPDATE training_assignments SET status = $3, completed_on = $4,
       self_reported = $5, waived_reason = $6 WHERE company_id = $1
     AND id = $2`, [co(ctx), a.id, to,
      to === "completed" ? b.completedOn : null,
      to === "completed" && !payroll,
      to === "waived" ? b.waivedReason : null]);
  await audit(ctx, "training.assignment.updated", "training-assignment",
    a.id, { status: to });
}
