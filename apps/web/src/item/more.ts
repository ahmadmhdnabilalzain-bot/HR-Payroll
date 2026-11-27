import { approvalItems, verdictOf } from "../demo/approvals";
import { requestRows } from "../demo/time-off";
import {
  day,
  daysBetween,
  historyOf,
  parties,
  previousOf,
  TYPE_LABEL,
  type FixAction,
  type ItemCtx,
  type ItemView,
} from "./model";

/** Leave requests and pay checks as items (item1). */

/** The leave request an approval decides, when it is one. */
export function leaveOfApproval(id: string, c: ItemCtx): string | null {
  return requestRows(c.d, c.s).find((r) => r.id === id ||
    r.approvalId === id)?.id ?? null;
}

const STATE_WORD = { waiting: "Waiting", booked: "Booked",
  declined: "Declined", withdrawn: "Withdrawn" } as const;

export function leave(id: string, c: ItemCtx): ItemView | null {
  const r = requestRows(c.d, c.s).find((x) => x.id === id);
  if (r === undefined) return null;
  const name = c.d.employee(r.employeeId).name.en;
  const type = c.d.people.leaveTypes().find((t) => t.id === r.leaveTypeId)
    ?.name.en ?? "Leave";
  const approver = c.d.employee(r.approverId).name.en;
  const ap = r.approvalId === null ? undefined
    : approvalItems(c.d, c.s).find((a) => a.id === r.approvalId);
  const open = r.state === "waiting";
  const asOf = c.d.payCalendar().asOf;
  const since = ap?.requestedOn ?? asOf;
  const actions: FixAction[] = open && ap !== undefined &&
    verdictOf(c.s, ap) === undefined ? [{ kind: "decide", approval: ap }]
    : [];
  const span = r.startDate === r.endDate ? day(r.startDate)
    : `${day(r.startDate)} to ${day(r.endDate)}`;
  const p = parties("leave", c, r.employeeId, null);
  return { type: "leave", id, kind: "leave", typeLabel: TYPE_LABEL.leave,
    title: `${type}: ${name}, ${span}`,
    summary: `${name} asked for ${type.toLowerCase()}, ${span}; ` +
      `${approver} decides.`,
    status: { word: STATE_WORD[r.state], tone: open ? "warn"
      : r.state === "booked" ? "done" : "neutral" }, open,
    severity: null, since, sinceWhat: `Asked on ${day(since)}`,
    days: daysBetween(since, asOf), personId: r.employeeId,
    why: r.reason.en !== "" ? `Reason given: ${r.reason.en}.`
      : "The person asked for time off.",
    fix: open ? [`${approver} books it or declines it.`,
      "HR then books it on the calendar and in pay."]
      : ["Decided. Undo is on the decision itself."],
    actions,
    owner: [{ ...(p.owner[0] ?? { role: "line-manager",
      roleText: "Line manager", personId: null }),
    personId: r.approverId }, ...p.owner.slice(1)],
    informed: p.informed,
    history: historyOf("leave", id, c, (e) => r.approvalId !== null &&
      e.subject.item?.type === "decision" &&
      e.subject.item.id === r.approvalId),
    previous: previousOf(r.employeeId, "leave", id, c),
    solvedBefore: null,
    context: { label: "Open time off", href: "#/time-off" },
    amount: null };
}

export function anomaly(id: string, c: ItemCtx): ItemView | null {
  const f = c.d.checks.anomalies(Object.keys(c.s.ibans)).findings
    .find((x) => x.id === id);
  if (f === undefined) return null;
  const note = c.s.checkMarks[id];
  const asOf = c.d.payCalendar().asOf;
  return { type: "anomaly", id, kind: "anomaly",
    typeLabel: TYPE_LABEL.anomaly, title: `${f.ruleLabel}: ${f.name}`,
    summary: f.what, status: note === undefined
      ? { word: "To check", tone: "warn" } : { word: note.mark ===
        "reviewed" ? "Reviewed" : "Marked as expected", tone: "done" },
    open: note === undefined, severity: { word: "Check", tone: "warn" },
    since: asOf, sinceWhat: "Found when the run was checked", days: 0,
    personId: f.employeeId,
    why: `${f.what} A plain rule with a sample threshold flagged it; ` +
      "it is a question for a person, not a change to pay.",
    fix: ["Look at the figures on the person's payslip.",
      "Mark it reviewed, or expected if it is a known change."],
    actions: note === undefined ? [{ kind: "check-mark", id,
      employeeId: f.employeeId }] : [{ kind: "check-unmark", id,
      employeeId: f.employeeId }],
    ...parties("anomaly", c, f.employeeId, null),
    history: historyOf("anomaly", id, c),
    previous: previousOf(f.employeeId, "anomaly", id, c),
    solvedBefore: null,
    context: { label: "Open anomaly checks", href: "#/reports/anomalies" },
    amount: null };
}
