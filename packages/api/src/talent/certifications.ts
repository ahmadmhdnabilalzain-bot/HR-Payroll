import {
  TRAINING_NOTE,
  type Certification,
  type CertificationCreate,
  type CertificationUpdate,
  type ComplianceStatus,
  type TrainingCompliance,
} from "@payroll/contract";
import { daysBetween } from "@payroll/engine";
import { isoTimestamp } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { assignmentRows } from "./assignments";
import { deriveExpiry, expiryState } from "./cert-expiry";
import { computeCompliance } from "./compliance";
import { courses, loadCourse, requirements } from "./courses";
import { changedKeys, co, found, isPayroll, nowIso, today } from "./ctx";
import type { IdCtx } from "./ctx";
import { managers, seesEmployee } from "./okr-access";
import { people, personRefs } from "./people";
import { getTalentSettings } from "./settings";

interface Row { id: string; employee_id: string; name: string;
  issuer: string | null; course_id: string | null;
  certificate_number: string | null; issued_on: unknown;
  expires_on: unknown; expiry_derived: boolean;
  status: Certification["status"]; verified_by: string | null;
  verified_at: string | null }

const dateOf = (v: unknown) => v === null ? null : v instanceof Date
  ? v.toISOString().slice(0, 10) : String(v).slice(0, 10);

async function toCerts(ctx: ReqCtx, rows: Row[]): Promise<Certification[]> {
  const refs = await personRefs(ctx.tx, co(ctx),
    rows.map((r) => r.employee_id));
  const alert = (await getTalentSettings(ctx.tx, co(ctx))).certAlertDays;
  return rows.map((r) => {
    const exp = dateOf(r.expires_on);
    return { id: r.id, employee: refs.get(r.employee_id)!, name: r.name,
      issuer: r.issuer, courseId: r.course_id,
      certificateNumber: r.certificate_number,
      issuedOn: dateOf(r.issued_on)!, expiresOn: exp,
      expiryDerived: r.expiry_derived, status: r.status,
      verifiedBy: r.verified_by, verifiedAt: r.verified_at === null ? null
        : isoTimestamp(r.verified_at),
      expiry: expiryState(exp, today(ctx), alert) };
  });
}

async function visibleRows(ctx: ReqCtx) {
  const m = await managers(ctx);
  return (await ctx.tx.query<Row>(`SELECT * FROM certifications
    WHERE company_id = $1 ORDER BY issued_on, id`, [co(ctx)]))
    .filter((r) => seesEmployee(ctx, m, r.employee_id));
}

export async function listCerts(ctx: ReqCtx<unknown, { employeeId?: string;
  status?: Certification["status"] }>) {
  const q = ctx.query;
  const rows = (await visibleRows(ctx)).filter((r) =>
    (q.employeeId === undefined || r.employee_id === q.employeeId) &&
    (q.status === undefined || r.status === q.status));
  return { items: await toCerts(ctx, rows) };
}

async function one(ctx: ReqCtx, id: string) {
  const [r] = await ctx.tx.query<Row>(`SELECT * FROM certifications
    WHERE company_id = $1 AND id = $2`, [co(ctx), id]);
  return (await toCerts(ctx, [found(r)]))[0]!;
}

/** Employees for self only; owner and hr for anyone. */
export async function createCert(ctx: ReqCtx<CertificationCreate>) {
  const b = ctx.body;
  const own = ctx.tenant!.employeeId;
  const emp = b.employeeId ?? own;
  if (emp === null) throw new ApiError("NO_EMPLOYEE_LINK");
  if (!isPayroll(ctx) && emp !== own) throw new ApiError("FORBIDDEN");
  const m = await managers(ctx);
  if (!m.has(emp)) throw new ApiError("NOT_FOUND");
  const course = b.courseId === undefined ? null
    : await loadCourse(ctx.tx, co(ctx), b.courseId);
  const derived = b.expiresOn === undefined && course !== null &&
    course.certificateValidityMonths !== null;
  const expires = b.expiresOn ?? (derived ? deriveExpiry(b.issuedOn,
    course!.certificateValidityMonths) : null);
  const id = ctx.deps.newId();
  await ctx.tx.query(
    `INSERT INTO certifications (id, company_id, employee_id, name, issuer,
       course_id, certificate_number, issued_on, expires_on, expiry_derived,
       status, created_by, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active', $11, $12)`,
    [id, co(ctx), emp, b.name, b.issuer ?? null, b.courseId ?? null,
      b.certificateNumber ?? null, b.issuedOn, expires, derived,
      ctx.user!.id, nowIso(ctx)]);
  await audit(ctx, "certification.created", "certification", id);
  return one(ctx, id);
}

/** Status changes, verification and expiry edits: owner and hr. */
export async function updateCert(ctx: IdCtx<CertificationUpdate>) {
  const c = await one(ctx, ctx.params.id);
  const m = await managers(ctx);
  if (!seesEmployee(ctx, m, c.employee.employeeId)) {
    throw new ApiError("NOT_FOUND");
  }
  if (!isPayroll(ctx)) throw new ApiError("FORBIDDEN");
  const b = ctx.body;
  await ctx.tx.query(
    `UPDATE certifications SET status = $3, expires_on = $4,
       expiry_derived = $5, verified_by = $6, verified_at = $7
     WHERE company_id = $1 AND id = $2`,
    [co(ctx), c.id, b.status ?? c.status,
      b.expiresOn === undefined ? c.expiresOn : b.expiresOn,
      b.expiresOn === undefined ? c.expiryDerived : false,
      b.verify === true ? ctx.user!.id : c.verifiedBy,
      b.verify === true ? nowIso(ctx) : c.verifiedAt]);
  await audit(ctx, "certification.updated", "certification", c.id,
    { changed: changedKeys(b) });
  return one(ctx, c.id);
}

/** Active certificates of active people in scope, due soon or expired. */
export async function certAlerts(ctx: ReqCtx) {
  const now = today(ctx);
  const active = new Set((await people(ctx.tx, co(ctx), now))
    .filter((p) => p.active).map((p) => p.employeeId));
  const certs = await toCerts(ctx, (await visibleRows(ctx)).filter((r) =>
    r.status === "active" && active.has(r.employee_id)));
  const items = certs.filter((c) => c.expiry === "due-soon" ||
    c.expiry === "expired").map((c) => ({ certificationId: c.id,
    employee: c.employee, name: c.name, expiresOn: c.expiresOn!,
    daysLeft: daysBetween(now, c.expiresOn!),
    state: c.expiry as "due-soon" | "expired" }));
  items.sort((a, b) => a.expiresOn < b.expiresOn ? -1
    : a.expiresOn > b.expiresOn ? 1 : 0);
  return { items };
}

type CompQ = { departmentId?: string; jobTitle?: string; courseId?: string };

const STATUSES: ComplianceStatus[] = ["compliant", "due-soon", "expired",
  "pending", "overdue", "waived"];

function counts(rows: { status: ComplianceStatus }[]) {
  const out = Object.fromEntries(STATUSES.map((s) => [s, 0])) as
    Record<ComplianceStatus, number>;
  for (const r of rows) out[r.status]++;
  return out;
}

/** Owner and hr: everyone; a manager: self and direct reports. */
export async function trainingCompliance(ctx: ReqCtx<unknown, CompQ>)
  : Promise<TrainingCompliance> {
  const q = ctx.query;
  const now = today(ctx);
  const m = await managers(ctx);
  const emps = (await people(ctx.tx, co(ctx), now)).filter((p) =>
    seesEmployee(ctx, m, p.employeeId));
  const cs = await courses(ctx.tx, co(ctx));
  const rows = computeCompliance({ today: now,
    dueSoonDays: (await getTalentSettings(ctx.tx, co(ctx)))
      .trainingDueSoonDays,
    employees: emps.map((p) => ({ employeeId: p.employeeId,
      name: p.fullName, departmentId: p.departmentId, jobTitle: p.jobTitle,
      joiningDate: p.joiningDate, active: p.active })),
    requirements: (await requirements(ctx.tx, co(ctx)))
      .filter((r) => r.status === "active"), courses: cs,
    assignments: (await assignmentRows(ctx)).map((a) => ({
      employeeId: a.employee_id, courseId: a.course_id, status: a.status,
      completedOn: dateOf(a.completed_on) })) }).filter((r) =>
    (q.departmentId === undefined || r.departmentId === q.departmentId) &&
    (q.jobTitle === undefined || r.jobTitle === q.jobTitle) &&
    (q.courseId === undefined || r.courseId === q.courseId));
  const courseIds = [...new Set(rows.map((r) => r.courseId))];
  const titles = [...new Set(rows.map((r) => r.jobTitle))].sort();
  return { asOf: now, rows,
    byCourse: courseIds.map((id) => ({ courseId: id,
      title: cs.find((c) => c.id === id)?.title ?? "",
      counts: counts(rows.filter((r) => r.courseId === id)) })),
    byJobTitle: titles.map((t) => ({ jobTitle: t,
      counts: counts(rows.filter((r) => r.jobTitle === t)) })),
    note: TRAINING_NOTE };
}
