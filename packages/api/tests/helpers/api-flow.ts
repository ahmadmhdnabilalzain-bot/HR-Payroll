import { securityIpAllowListFlow } from "./security-ip-allow-list-flow";
import { securitySignInCodeFlow } from "./security-sign-in-code-flow";
import { securitySupportSeatsFlow } from "./security-support-seats-flow";
import { routeById } from "@payroll/contract";
import { appendAudit } from "../../src/audit/audit";
import { withTenant } from "../../src/db/tenant";
import { saveBank } from "../../src/people/employee-writes";
import { timeFlow } from "./conformance-time";
import { base32Decode, totpCode } from "../../src/auth/totp";
import { channelFlow } from "./api-flow-channels";
import { crmFlow } from "./conformance-crm";
import { setCrmModule } from "./crm-world";
import { helpdeskFlow } from "./conformance-helpdesk";
import { setHelpdeskModule } from "./helpdesk-world";
import { documentFlow } from "./api-flow-documents";
import { fileLifeFlow } from "./api-flow-file-life";
import { expenseReports, expensesFlow } from "./conformance-expenses";
import { hrFlow } from "./conformance-hr";
import { messagingFlow } from "./conformance-messaging";
import { monitorFlow } from "./conformance-monitor";
import { biFlow } from "./conformance-bi";
import { proFlow } from "./conformance-pro";
import { warningsFlow } from "./conformance-warnings";
import { recoveryFlow } from "./conformance-recovery";
import { tenantFlow } from "./conformance-tenant";
import { purchaseFlow } from "./conformance-purchase";
import { ledgerFlow, ledgerSetup } from "./conformance-ledger";
import { seedAttendance } from "./seed-attendance";
import { salaryOf } from "./seed";
import { call, makeApp, PASSWORD, type Res } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;
export interface Hit { id: string; res: Res }

/** Calls one route by id and records the response. */
export function recorder(ctx: Ctx, hits: Hit[]) {
  return async (id: string, token: string | null, company: string | null,
    params: Record<string, string> = {}, body?: unknown,
    extra: { query?: string; headers?: Record<string, string> } = {}) => {
    const def = routeById(id);
    let path = def.path;
    for (const [k, v] of Object.entries(params)) {
      path = path.replace(`{${k}}`, v);
    }
    const res = await call(ctx.app, token, company, def.method,
      path + (extra.query ?? ""), body, extra.headers);
    hits.push({ id, res });
    return res;
  };
}

export type Hitter = ReturnType<typeof recorder>;

export async function mfaToken(ctx: Ctx, hit: Hitter, token: string,
  email: string): Promise<string> {
  const e = await hit("enrolMfa", token, null, {}, { password: PASSWORD });
  const secret = base32Decode(e.body.secret);
  const code = () => totpCode(secret, Math.floor(ctx.clock.now.getTime()
    / 1000));
  await hit("confirmMfa", token, null, {}, { code: code(), password:
    PASSWORD });
  ctx.clock.advance(30_000);
  const l = await hit("login", null, null, {}, { email, password: PASSWORD,
    totp: code() });
  // One step-up with a fresh code (the route's happy path).
  ctx.clock.advance(30_000);
  await hit("stepUpMfa", l.body.token, null, {}, { code: code() });
  return l.body.token;
}

export async function join(hit: Hitter, owner: string, c: string,
  email: string,
  role: string, employeeId?: string) {
  const body: Record<string, string> = { email, role };
  if (employeeId !== undefined) body.employeeId = employeeId;
  const inv = await hit("inviteUser", owner, c, {}, body);
  return hit("acceptInvite", null, null, {}, { setupToken:
    inv.body.setupToken, password: PASSWORD, displayName: role });
}

/** One call to every route, in a working order. */
export async function runFlow(ctx: Ctx, hit: Hitter): Promise<void> {
  await securityIpAllowListFlow(ctx, hit);
  await securitySignInCodeFlow(ctx, hit);
  await securitySupportSeatsFlow(ctx, hit);
  await hit("health", null, null);
  const su = await hit("signup", null, null, {}, { companyName: "Conf LLC",
    email: "conf@example.com", password: PASSWORD, displayName: "Owner" });
  const c = su.body.memberships[0].companyId as string;
  await hit("getMe", su.body.token, null);
  await hit("getCompany", su.body.token, null);
  const owner = await mfaToken(ctx, hit, su.body.token, "conf@example.com");
  await hit("getCompany", owner, c);
  await hit("updateCompany", owner, c, {}, { wps: {
    employerId: "0000000123456", bankRoutingCode: "802420101" } });
  const emp = await people(hit, owner, c);
  const o2 = await join(hit, owner, c, "o2@example.com", "owner");
  const owner2 = await mfaToken(ctx, hit, o2.body.token, "o2@example.com");
  const e = await join(hit, owner, c, "e@example.com", "employee", emp);
  const x = await join(hit, owner, c, "x@example.com", "hr");
  await hit("listUsers", owner, c);
  await hit("changeUserRole", owner, c, { id: x.body.user.id },
    { role: "manager" });
  await leave(hit, owner, e.body.token, c, emp);
  await attendance(hit, owner, e.body.token, c);
  await documentFlow(hit, { owner, emp: e.body.token, c, id: emp });
  await expensesFlow(hit, owner, e.body.token, c);
  const led = await ledgerSetup(ctx.deps.db, c, su.body.user.id,
    o2.body.user.id);
  // Time comes from attendance records, and a month not yet begun is not
  // paid (LEDGER 24bo): the flow pays March and the months before it.
  for (const [year, month] of [[2025, 10], [2025, 11], [2025, 12],
    [2026, 1], [2026, 3]] as const) {
    await seedAttendance(ctx.deps, c, { year, month }, su.body.user.id);
  }
  const runId = await payroll(hit, owner, owner2, e.body.token, c, emp);
  await salaryFileFlow(ctx, hit, owner, owner2, c);
  await correctionFlow(ctx, hit, { owner, owner2, c, emp });
  await chainFlow(hit, owner, owner2, c);

  await tenantFlow(hit, owner, e.body.token, c);
  await purchaseFlow(hit, e.body.token, c);
  await expenseReports(hit, owner, c, runId);
  await ledgerFlow(hit, led, c, owner, owner2, runId);
  await channelFlow(ctx, hit, { owner, owner2, emp: e.body.token,
    empId: emp, company: c });
  await timeFlow({ hit, owner, emp: e.body.token, c, empId: emp });
  await warningsFlow(ctx, hit, { owner, emp: e.body.token, c,
    empId: emp });
  await hrFlow(hit, { owner, ownerId: su.body.user.id, owner2,
    emp: e.body.token, empUserId: e.body.user.id, employeeId: emp, c });
  await recoveryFlow(ctx, hit, owner, c);
  await monitorFlow(ctx, hit, { owner, c });
  await proFlow(hit, { owner, c });
  await biFlow(hit, { owner, c });
  await setCrmModule(ctx, c, su.body.user.id, true);
  await crmFlow(hit, owner, owner2, o2.body.user.id, c);
  await setHelpdeskModule(ctx, c, su.body.user.id, true);
  await helpdeskFlow(hit, owner, su.body.user.id, c);
  await messagingFlow(ctx, hit, { owner, c });
  await hit("listAuditEvents", owner, c, {}, undefined,
    { query: "?limit=10" });
  await hit("verifyAuditChain", owner, c);
  await hit("logout", owner, null);
  await hit("getMe", owner, null);
}

/** The sign-off chain: set, read, one run signed through it. */
async function chainFlow(hit: Hitter, owner: string, owner2: string,
  c: string) {
  await hit("getPayRunChain", owner, c);
  await hit("putPayRunChain", owner, c, {}, { steps: [
    { who: "hr", mfaStepUp: false }, { who: "owner", mfaStepUp: true }] });
  await hit("putPayGroupChain", owner, c, { group: "ops" }, { steps: [
    { who: "hr", mfaStepUp: false }, { who: "owner", mfaStepUp: true }] });
  await hit("getPayGroupChain", owner, c, { group: "ops" });
  await hit("listPayGroupChains", owner, c);
  const run = await hit("createPayRun", owner, c, {},
    { period: { year: 2025, month: 10 }, entries: [],
      allowEarlierPeriod: true },
    { headers: { "idempotency-key": "aug" } });
  await hit("signOffPayRun", owner2, c, { id: run.body.id });
}

/**
 * The neutral salary file routes answer only for a route that is not
 * `required`, so the company takes the `excluded` route here (the
 * owner's route, which writes a config version and the profile as the
 * app role) and one more run is filed, while the
 * flow has one employee with pay and bank details.
 */
async function salaryFileFlow(ctx: Ctx, hit: Hitter, owner: string,
  owner2: string, c: string) {
  // Two changes: the first creates the profile (an INSERT), the second
  // changes it (an UPDATE, where the guard of migration 2009 fires).
  await hit("setWpsRoute", owner, c, {}, { route: "unconfirmed" });
  await hit("setWpsRoute", owner, c, {}, { route: "excluded" });
  const run = await hit("createPayRun", owner, c, {},
    { period: { year: 2025, month: 12 }, entries: [],
      allowEarlierPeriod: true },
    { headers: { "idempotency-key": "may" } });
  const id = run.body.id as string;
  await hit("approvePayRun", owner2, c, { id });
  const file = await hit("generateSalaryFile", owner, c, { id });
  await hit("getSalaryFile", owner, c, { id: file.body.id });
  await hit("downloadSalaryFile", owner, c, { id: file.body.id });
}

/**
 * An account correction needs a run approved with a bad account, which
 * approval no longer allows: the state of a run approved before the
 * check is made here as the owner role does (bad account written direct,
 * draft approved by SQL). Then the four routes run in order: ask, list,
 * decline, ask again, sign off by a different owner.
 */
async function correctionFlow(ctx: Ctx, hit: Hitter, o: { owner: string;
  owner2: string; c: string; emp: string }) {
  const BAD = "AE070331234567890123465";
  await withTenant(ctx.deps.db, { companyId: o.c, userId: null },
    (tx) => saveBank(tx, ctx.deps, o.c, o.emp,
      { routingCode: "803320101", iban: BAD }));
  const run = await hit("createPayRun", o.owner, o.c, {},
    { period: { year: 2025, month: 11 }, entries: [],
      allowEarlierPeriod: true },
    { headers: { "idempotency-key": "june" } });
  const id = run.body.id as string;
  await withTenant(ctx.deps.db, { companyId: o.c, userId: null }, (tx) =>
    tx.query(`UPDATE pay_runs SET status = 'approved', approved_by =
       gen_random_uuid(), approved_at = now() WHERE id = $1`, [id]));
  // The fix is written direct, with an audit entry that names no person
  // (the flow's owner wrote the earlier value and could not sign it).
  await withTenant(ctx.deps.db, { companyId: o.c, userId: null },
    async (tx) => {
      await saveBank(tx, ctx.deps, o.c, o.emp,
        { routingCode: "803320101", iban: "AE070331234567890123456" });
      await appendAudit(tx, { companyId: o.c,
        at: ctx.deps.now().toISOString(), actorUserId: null,
        action: "employee.bank.updated", entityType: "employee",
        entityId: o.emp, data: { changed: ["routingCode", "iban"] } });
    });
  const asked = await hit("requestAccountCorrection", o.owner, o.c, { id });
  await hit("listAccountCorrections", o.owner, o.c, { id });
  await hit("listUnexplainedAbsences", o.owner, o.c, { id });
  await hit("decideAbsence", o.owner, o.c, {}, { employeeId: o.emp,
    date: "2026-03-10", decision: "justified-leave" });
  await hit("declineAccountCorrection", o.owner2, o.c,
    { id: asked.body.id });
  const again = await hit("requestAccountCorrection", o.owner, o.c, { id });
  await hit("signOffAccountCorrection", o.owner2, o.c,
    { id: again.body.id });
  const pc = { reason: "Conformance", lines: [{ employeeId: o.emp,
    kind: "other", direction: "owed-back", amount: "1.00" }] };
  const c1 = await hit("createPayCorrection", o.owner, o.c, { id }, pc);
  await hit("listPayCorrections", o.owner, o.c, { id });
  await hit("getPayCorrection", o.owner, o.c, { id: c1.body.id });
  await hit("putPayLeaverSettings", o.owner, o.c, {},
    { settlementInFile: false });
  await hit("putOtherPaymentChain", o.owner, o.c, {}, { steps: [
    { who: "hr", mfaStepUp: false }, { who: "owner", mfaStepUp: true }] });
  await hit("getOtherPaymentChain", o.owner, o.c);
  const op = { type: "bonus", employeeId: o.emp, amount: "10.00",
    reason: "Conformance bonus" };
  const p1 = await hit("createOtherPayment", o.owner, o.c, {}, op);
  await hit("listOtherPayments", o.owner, o.c);
  await hit("getOtherPayment", o.owner, o.c, { id: p1.body.id });
  await hit("signOffOtherPayment", o.owner2, o.c, { id: p1.body.id });
  await hit("recordOtherPayment", o.owner, o.c, { id: p1.body.id },
    { reference: "CONF-1" });
  await hit("downloadOtherPaymentFile", o.owner, o.c, { id: p1.body.id });
  await hit("attachOtherPaymentStatementLine", o.owner2, o.c,
    { id: p1.body.id }, { reference: "CONF-1", date: "2026-03-12",
      amount: "10.00" });
  const p2 = await hit("createOtherPayment", o.owner, o.c, {}, op);
  await hit("declineOtherPayment", o.owner2, o.c, { id: p2.body.id },
    { reason: "Conformance decline" });
  const p3 = await hit("createOtherPayment", o.owner, o.c, {}, op);
  await hit("voidOtherPayment", o.owner, o.c, { id: p3.body.id });
  await hit("getPayLeaverSettings", o.owner, o.c);
  await hit("listPayLoanBalances", o.owner, o.c);
  await hit("getPayRunLeaverSettlements", o.owner, o.c, { id });
  await hit("voidPayCorrection", o.owner, o.c, { id: c1.body.id });
  const c2 = await hit("createPayCorrection", o.owner, o.c, { id }, pc);
  await hit("declinePayCorrection", o.owner2, o.c, { id: c2.body.id });
  const c3 = await hit("createPayCorrection", o.owner, o.c, { id }, pc);
  await hit("signOffPayCorrection", o.owner2, o.c, { id: c3.body.id });
}

async function people(hit: Hitter, t: string, c: string) {
  const d = await hit("createDepartment", t, c, {}, { name: "Ops" });
  await hit("updateDepartment", t, c, { id: d.body.id }, { nameAr: null });
  await hit("listDepartments", t, c);
  const e = await hit("createEmployee", t, c, {}, { number: "E-1",
    fullName: "Emp One", jobTitle: "Clerk", nationality: "IN",
    workerClass: "expat-full-time", joiningDate: "2019-01-01",
    labourPersonId: "00000000000001", departmentId: d.body.id });
  const id = e.body.id as string;
  await hit("updateEmployee", t, c, { id }, { jobTitle: "Senior Clerk" });
  await hit("putEmployeeSalary", t, c, { id }, salaryOf("4000.00"));
  await hit("putEmployeeBank", t, c, { id }, { routingCode: "803320101",
    iban: "AE070331234567890123456" });
  await hit("getEmployeeBank", t, c, { id });
  await hit("listEmployees", t, c);
  await hit("getEmployee", t, c, { id });
  await hit("putEmployeeSalary", t, c, { id }, { components: [] });
  return id;
}

async function leave(hit: Hitter, owner: string, emp: string, c: string,
  id: string) {
  const lt = await hit("createLeaveType", owner, c, {}, { name: "Annual",
    paid: true, annualDays: 30 });
  await hit("updateLeaveType", owner, c, { id: lt.body.id },
    { nameAr: null });
  await hit("listLeaveTypes", emp, c);
  await hit("createLeaveAdjustment", owner, c, {}, { employeeId: id,
    leaveTypeId: lt.body.id, year: 2026, days: 1, reason: "carry" });
  const req = (start: string) => hit("createLeaveRequest", emp, c, {},
    { leaveTypeId: lt.body.id, startDate: start, endDate: start });
  const a = await req("2026-05-04");
  await hit("approveLeaveRequest", owner, c, { id: a.body.id }, {});
  const b = await req("2026-05-05");
  await hit("rejectLeaveRequest", owner, c, { id: b.body.id }, {});
  const d = await req("2026-05-06");
  await hit("cancelLeaveRequest", emp, c, { id: d.body.id });
  await hit("listLeaveRequests", emp, c);
  await hit("getLeaveBalances", emp, c, { id }, undefined,
    { query: "?year=2026" });
}

async function attendance(hit: Hitter, owner: string, emp: string,
  c: string) {
  const i = await hit("clockIn", emp, c);
  await hit("clockOut", emp, c);
  await hit("listAttendance", emp, c, {}, undefined,
    { query: "?from=2026-01-01&to=2026-12-31" });
  await hit("correctAttendance", owner, c, { id: i.body.id }, {
    clockIn: "2026-02-28T05:00:00.000Z",
    clockOut: "2026-02-28T13:00:00.000Z", note: "fixed" });
}

async function payroll(hit: Hitter, owner: string, owner2: string,
  emp: string, c: string, empId: string) {
  const post = (key: string, month: number) => hit("createPayRun", owner, c,
    {}, { period: { year: 2026, month }, entries: [],
      allowEarlierPeriod: true },
    { headers: { "idempotency-key": key } });
  await hit("getPayrollPolicy", owner, c);
  await hit("putPayrollPolicy", owner, c, {}, { overtimeMinMinutes: 0,
    overtimeRoundMinutes: 1, overtimeRounding: "nearest" });
  await hit("putPayTerms", owner, c, { id: empId }, {
    probationEndDate: null, normalHoursPerDay: 8, shiftWorker: false });
  await hit("getPayTerms", owner, c, { id: empId });
  const ded = await hit("createPayDeduction", owner, c, {}, {
    employeeId: empId, kind: "damage", ref: "DM-1", amount: "100.00",
    consentOnFile: true });
  await hit("listPayDeductions", owner, c);
  await hit("cancelPayDeduction", owner, c, { id: ded.body.id });
  const april = await post("apr", 1);
  await hit("voidPayRun", owner, c, { id: april.body.id });
  const run = await post("mar", 3);
  const id = run.body.id as string;
  await hit("listPayRuns", owner, c);
  await hit("getPayRun", owner, c, { id });
  await hit("listPayRunPayslips", owner, c, { id });
  await hit("approvePayRun", owner2, c, { id });
  const mine = await hit("listMyPayslips", emp, c);
  await hit("getPayslip", emp, c, { id: mine.body.items[0].id });
  const sif = await hit("generateSif", owner, c, { id });
  await hit("getSifFile", owner, c, { id: sif.body.id });
  await hit("downloadSifFile", owner, c, { id: sif.body.id });
  // The payment channel (24cb): the demo channel sends the file once.
  await hit("getPaymentChannel", owner, c);
  await hit("putPaymentChannel", owner, c, {}, { id: "sandbox" });
  await hit("submitPayment", owner, c, { id }, {});
  await hit("getPayment", owner, c, { id });
  await fileLifeFlow(hit, owner, owner2, c, id);
  return id;
}
