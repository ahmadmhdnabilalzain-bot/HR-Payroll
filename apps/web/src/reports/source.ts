import {
  appendAuditEvents,
  auditEvents,
  auditRows,
  auditRowsOf,
  DEMO_LABELS,
  employeeById,
  HISTORY_SICK,
  isDemoLabelKey,
  payrollHistory,
  reportMonth,
  varianceBetween,
  verifyAuditChain,
  workingDaysBetween,
  type AuditEvent,
  type DemoCompany,
  type DemoEmployee,
} from "@payroll/demo-data";
import { fils } from "@payroll/engine";
import { turnoverText } from "./fmt";
import {
  headsExplains,
  historyExplains,
  leaveExplain,
  varianceExplains,
} from "./source-explain";
import { auditDrafts } from "../demo/audit-state";
import type {
  AuditCheck,
  AuditView,
  DeptHeads,
  LeavePerson,
  MonthRow,
  OvertimeLine,
  ReportsSource,
  VarianceView,
} from "./types";
import { demoCompany } from "../tenant/company";

/**
 * The only report file that imports the package (a lazy chunk, beside
 * the pay run's). Everything the new report screens show is worked out
 * here from the package's own selectors; nothing is typed in.
 */

/** Plain words for the audit trail's action codes. */
const ACTION: Record<string, string> = {
  "access.user-invited": "User invited",
  "access.role-changed": "Role changed",
  "access.api-key-created": "Key created",
  "access.webhook-created": "Webhook created",
  "access.webhook-replayed": "Webhook replayed",
  "access.webhook-added": "Webhook endpoint added",
  "access.webhook-secret-shown": "Webhook secret shown",
  "access.review-completed": "Access review done",
  "setup.mfa-required": "Two-step sign-in required",
  "payrun.calculated": "Pay run worked out",
  "payrun.submitted": "Pay run sent for sign-off",
  "payrun.approved": "Pay run signed off",
  "pay-run.approved": "Pay run signed off",
  "payrun.signed-off": "Pay run signed off",
  "wps.file-created": "Salary file made",
  "wps.file-sent": "Salary file sent",
  "leave.requested": "Leave asked for",
  "leave.approved": "Leave booked",
  "leave.rejected": "Leave declined",
  "leave.signed-off": "Leave booked",
  "leave.declined": "Leave declined",
  "expense.submitted": "Expense sent",
  "expense.approved": "Expense signed off",
  "expense.signed-off": "Expense signed off",
  "salary.revised": "Salary revised",
  "salary.approved": "Salary change signed off",
  "salary.signed-off": "Salary change signed off",
  "employee.created": "Employee added",
  "employee.resignation-recorded": "Resignation recorded",
  "settlement.prepared": "Settlement prepared",
  "access.api-key-revoked": "Key revoked",
  "access.api-key-restored": "Key restored",
  "pay.iban-saved": "Bank account saved",
  "pay.iban-cleared": "Bank account cleared",
  "pay.salary-held": "Pay held",
  "pay.salary-released": "Pay released",
  "pay.plan-signed-off": "Pay plan signed off",
  "payrun.declined": "Pay run declined",
  "payrun.decision-undone": "Pay run decision taken back",
  "leave.decision-undone": "Leave decision taken back",
  "expense.declined": "Expense declined",
  "expense.decision-undone": "Expense decision taken back",
  "time.overtime-accepted": "Overtime accepted",
  "time.overtime-declined": "Overtime declined",
  "time.leave-requested": "Leave asked for",
  "time.leave-withdrawn": "Leave request withdrawn",
  "time.leave-restored": "Leave request restored",
  "people.document-signed": "Document signed",
  "people.document-declined": "Document declined",
  "people.signature-undone": "Signature taken back",
  "people.signing-reminder": "Signing reminder sent",
  "setup.rule-changed": "Rule changed",
  "setup.rule-change-undone": "Rule change taken back",
  "setup.connection-changed": "Connection changed",
  "access.review-signed-off": "Access review signed off",
  "access.request-raised": "Access or role change asked for",
  "access.request-signed": "Access request signed",
  "access.request-declined": "Access request declined",
  "access.request-signature-undone": "Access request step taken back",
  "access.review-sign-off-undone": "Access review sign-off taken back",
  "hire.signed-off": "New employee signed off",
  "hire.declined": "New employee declined",
  "hire.decision-undone": "New employee decision taken back",
  "correction.signed-off": "Time card correction booked",
  "correction.declined": "Time card correction declined",
  "payrequest.signed-off": "Pay request signed off",
  "payrequest.declined": "Pay request declined",
  "people.new-employee-sent": "New employee sent for sign-off",
  "time.correction-asked": "Time card correction asked for",
  "pay.request-sent": "Pay request sent for a decision",
  "pay.fine-decided": "Traffic fine decided",
  "pay.settlement-dues-added": "Other dues added to a settlement",
  "people.hr-question-asked": "Question sent to HR",
  "people.air-ticket-asked": "Air ticket asked for",
  "people.details-change-asked": "Change of details asked for",
  "time.clock-paused": "Time tracking paused",
  "time.clock-resumed": "Time tracking resumed",
  "item.asked": "Question sent", "item.reminded": "Reminder sent",
  "item.escalated": "Escalated", "item.messaged": "Message sent",
  "item.noted": "Note added", "item.assigned": "Task given",
};

const AREA: Record<string, string> = { pay: "Pay", people: "People",
  time: "Time off", access: "Access", setup: "Setup" };

/** Our words, not claims: "approved" reads "booked" or "signed off". */
export function plainAudit(text: string): string {
  const word = /leave/i.test(text) ? "booked" : "signed off";
  return text.replace(/\bapproved\b/g, word)
    .replace(/\brejected\b/g, "declined");
}

const deptName = (c: DemoCompany, id: string): string => {
  const d = c.departments.find((x) => x.id === id);
  const key = d?.labelKey ?? "";
  return isDemoLabelKey(key) ? DEMO_LABELS.en[key] : id;
};

const heldOn = (e: DemoEmployee, on: string): boolean =>
  e.joiningDate <= on && (e.leavingDate === null || e.leavingDate > on);

function monthRows(c: DemoCompany): MonthRow[] {
  return payrollHistory(c).map((m) => ({ month: m.month,
    label: reportMonth(m.month), paid: m.status === "paid",
    headcount: m.headcount, gross: m.gross, deductions: m.deductions,
    net: m.net, overtimeMinutes: m.overtimeMinutes,
    overtimeAmount: m.overtimeAmount,
    overtimePeople: m.lines.filter((l) => l.overtimeMinutes > 0).length,
    annualDays: m.leaveTaken.annual, sickDays: m.leaveTaken.sick,
    unpaidDays: m.leaveTaken.unpaid }));
}

function varianceView(c: DemoCompany, month: string,
  against: string): VarianceView {
  const v = varianceBetween(c, month, against);
  const h = payrollHistory(c);
  const at = (k: string) => h.find((m) => m.month === k)!;
  return { month, against, monthLabel: reportMonth(month),
    againstLabel: reportMonth(against), grossNow: at(month).gross,
    grossBefore: at(against).gross, grossChange: v.grossChange,
    netChange: v.netChange, headcountChange: v.headcountChange,
    drivers: v.drivers.map((d) => ({ key: d.key, label: d.label,
      amount: d.amount, people: d.people.map((id) =>
        employeeById(c, id).fullName) })), ...varianceExplains(c, v) };
}

function auditViews(c: DemoCompany,
  ev: readonly AuditEvent[] = auditEvents(c)): AuditView[] {
  const rows = ev === auditEvents(c) ? auditRows(c) : auditRowsOf(c, ev);
  return rows.map((r, i) => ({ id: r.id, seq: ev[i]!.seq,
    when: r.when, who: r.who, area: AREA[r.area] ?? r.area,
    action: ACTION[r.action] ?? r.action,
    summary: plainAudit(r.summary), subject: plainAudit(r.subjectLabel),
    shortHash: r.shortHash, shortPrev: r.shortPrev,
    ref: { kind: ev[i]!.subject.kind, id: ev[i]!.subject.id,
      type: ev[i]!.subject.type ?? null,
      personId: ev[i]!.subject.personId ?? null } }));
}

/** The chain check, with entry `tamperSeq` edited in this copy. */
function verify(events: readonly AuditEvent[], tamperSeq: number | null)
  : AuditCheck {
  return verifyAuditChain(tamperSeq === null ? events
    : events.map((e) => e.seq === tamperSeq
      ? { ...e, summary: `${e.summary} (edited)` } : e));
}

function departmentHeads(c: DemoCompany): DeptHeads[] {
  const asOf = c.asOf;
  return c.departments.map((d): DeptHeads => {
    const mine = c.employees.filter((e) => e.departmentId === d.id);
    return { name: deptName(c, d.id),
      start: mine.filter((e) => heldOn(e, "2026-01-01")).length,
      joined: mine.filter((e) => e.joiningDate > "2026-01-01" &&
        e.joiningDate <= asOf).length,
      departed: mine.filter((e) => e.leavingDate !== null &&
        e.leavingDate > "2026-01-01" && e.leavingDate <= asOf).length,
      now: mine.filter((e) => heldOn(e, asOf)).length };
  });
}

function overtimeLines(c: DemoCompany): OvertimeLine[] {
  return payrollHistory(c).flatMap((m) => m.lines
    .filter((l) => l.overtimeMinutes > 0)
    .map((l) => ({ month: m.month, name: employeeById(c,
      l.employeeId).fullName, minutes: l.overtimeMinutes,
    amount: l.overtimeAmount })));
}

function daysOf(from: string, to: string): number {
  return workingDaysBetween(from, to).length;
}

function leavePeople(c: DemoCompany): LeavePerson[] {
  return c.employees.map((e): LeavePerson => {
    const mine = c.leaveRequests.filter((r) => r.employeeId === e.id);
    const days = (type: string, status: string): number => mine
      .filter((r) => r.leaveTypeId === type && r.status === status)
      .reduce((n, r) => n + daysOf(r.startDate, r.endDate), 0);
    const bal = c.leaveBalances.find((b) => b.employeeId === e.id &&
      b.leaveTypeId === "lt-annual");
    const sick = HISTORY_SICK.filter(([id]) => id === e.id)
      .reduce((n, [, a, b]) => n + daysOf(a, b), 0);
    const waiting = mine.filter((r) => r.status === "pending")
      .reduce((n, r) => n + daysOf(r.startDate, r.endDate), 0);
    return { name: e.fullName, department: deptName(c, e.departmentId),
      annualLeft: bal?.availableDays ?? 0,
      annualTaken: (bal?.takenHalves ?? 0) / 2,
      sickDays: sick + days("lt-sick", "approved"),
      unpaidDays: days("lt-unpaid", "approved"), waitingDays: waiting };
  });
}

export function buildReportsSource(): ReportsSource {
  const c = demoCompany();
  const events = auditEvents(c);
  const people = leavePeople(c);
  const active = people.filter((p) => p.annualTaken + p.sickDays +
    p.unpaidDays + p.waitingDays > 0);
  const months = monthRows(c);
  const departments = departmentHeads(c);
  const sum = (k: "start" | "joined" | "departed" | "now"): number =>
    departments.reduce((n, d) => n + d[k], 0);
  const heads: DeptHeads = { name: "Everyone", start: sum("start"),
    joined: sum("joined"), departed: sum("departed"), now: sum("now") };
  const joiners = c.employees.filter((e) => e.joiningDate > "2026-01-01" &&
    e.joiningDate <= c.asOf).map((e) => e.fullName);
  const leavers = c.employees.filter((e) => e.leavingDate !== null &&
    e.leavingDate > "2026-01-01" && e.leavingDate <= c.asOf)
    .map((e) => e.fullName);
  const order = c.departments.map((d) => deptName(c, d.id));
  const dept = (id: string): string =>
    deptName(c, employeeById(c, id).departmentId);
  const seen = new Map<string, VarianceView>();
  return {
    asOf: c.asOf,
    months,
    variance: (month, against) => {
      const k = `${month}|${against}`;
      const hit = seen.get(k) ?? varianceView(c, month, against);
      seen.set(k, hit);
      return hit;
    },
    audit: auditViews(c),
    verifyAudit: (tamperSeq): AuditCheck => verify(events, tamperSeq),
    auditWith: (added) => {
      const all = appendAuditEvents(events, auditDrafts(added,
        events.at(-1)!.at));
      return { rows: auditViews(c, all),
        verify: (tamperSeq) => verify(all, tamperSeq) };
    },
    departments,
    joiners,
    leavers,
    overtime: overtimeLines(c),
    leave: active,
    leaveOthers: people.length - active.length,
    annualLeftTotal: people.reduce((n, p) => n + p.annualLeft, 0),
    grossTotal: fils(months.reduce((n, x) => n + x.gross, 0n)),
    overtimeTotal: fils(months.reduce((n, x) => n + x.overtimeAmount, 0n)),
    heads,
    turnover: turnoverText(heads),
    explain: { ...historyExplains(c, dept, order),
      ...headsExplains(c, departments, heads, joiners, leavers),
      "leave:annual-left": leaveExplain(c, people, order) },
  };
}
