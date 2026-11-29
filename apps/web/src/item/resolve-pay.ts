import { approvalHref, approvalItems, verdictOf }
  from "../demo/approvals";
import type { Approval } from "../demo/data/types";
import { issueHref } from "../home/IssueRow";
import { hrefOf } from "../demo/route";
import { requestRows as leaveRows } from "../demo/time-off";
import type { Ctx, Fix, ItemModel, Resolver } from "./types";
import { nameOf } from "./util";
import { salaryFile } from "../tenant/say";

/**
 * Pay-side items: a problem before sign-off, a decision, an expense
 * claim, overtime, a leave request, an unusual figure. Words are
 * plain and carry no amounts (the record's page shows those).
 */

const BANK_CODES: Record<string, string> = {
  SIF_HELD_NO_IBAN: "Bank details missing",
  IBAN_CHECKSUM: "Bank account does not check",
};

const BLOCKING = new Set(Object.keys(BANK_CODES));

const FIX_HOW: Record<string, string[]> = {
  "enter-iban": ["Enter the bank account in the box below.",
    "The check runs as you type; save when it passes.",
    "The held pay is released into the salary file."],
  review: ["Read the reason above and open the record if you need more.",
    "Mark it reviewed when you have looked.",
    "It stays in the history with your name and the date."],
  "renew-document": ["Start the renewal below.",
    "A task goes to HR and the person sees it on their papers.",
    "Upload the new copy when it arrives."],
  "confirm-pension": ["Open the pension page.",
    "Confirm the fund and rate with the bank.",
    "UAE nationals stay Not computed until then."],
};

/** A problem listed before sign-off (a bank detail, a review). */
export const payIssue: Resolver = (c, id) => {
  const { d, s } = c;
  const i = d.issues().find((x) => x.id === id);
  const code = id.split(":")[0] ?? "";
  const emp = i?.employeeId ?? /emp-\d+/.exec(id)?.[0] ?? null;
  if (i === undefined) {
    // A bank detail leaves the data once it passes: the page stays.
    const saved = emp !== null && s.ibans[emp] !== undefined &&
      BLOCKING.has(code);
    if (!saved || emp === null) return null;
    return gone(c, id, code, emp);
  }
  const open = s.resolved[i.id] === undefined;
  const hold = i.code === "SIF_HELD_NO_IBAN" || i.code === "IBAN_CHECKSUM";
  const step = i.fixKind === "enter-iban" ? { kind: "iban" as const,
    issue: i } : i.fixKind === "review" ? { kind: "tap" as const,
    issue: i, how: "reviewed" as const } : i.fixKind === "renew-document"
    ? { kind: "tap" as const, issue: i, how: "renewal" as const }
    : { kind: "steps" as const };
  return { type: "pay-issue", id, label: "Problem before sign-off",
    title: i.title.en, what: i.reason.en,
    why: hold ? "This person's pay is held until it is fixed, and the " +
      "run cannot go to the General manager for sign-off while it is."
      : "It does not hold anyone's pay, but it is worth a look before " +
        "the run goes for sign-off.",
    since: { iso: d.payCalendar().cutOff, word: "Found on the pay run " +
      "cut-off" },
    state: open ? "open" : "done", stateWord: open ? "Open"
      : s.resolved[i.id] === "renewal" ? "Renewal started" : "Reviewed",
    personId: i.employeeId, involves: i.employeeId === null ? []
      : [i.employeeId], ownerKey: "pay-run", ownerId: null,
    how: [i.suggestedFix.en, ...(FIX_HOW[i.fixKind] ?? [])],
    fix: step, record: { href: issueHref(i), label: "Open where it is " +
      "fixed" }, pay: true,
    facts: [{ label: "Pay run cut-off", value: "Cut-off for the run",
      iso: d.payCalendar().cutOff }, { label: "Sign off by",
      value: "Run goes to the General manager",
      iso: d.payCalendar().approveBy }] };
};

function gone(c: Ctx, id: string, code: string, emp: string): ItemModel {
  const { d } = c;
  return { type: "pay-issue", id, label: "Problem before sign-off",
    title: BANK_CODES[code] ?? "Problem before sign-off",
    what: `Bank details for ${nameOf(d, emp)}.`,
    why: `It held this person's pay out of the ${salaryFile()}.`,
    since: { iso: d.payCalendar().cutOff, word: "Found on the pay run " +
      "cut-off" },
    state: "done", stateWord: "Fixed: bank account saved",
    personId: emp, involves: [emp], ownerKey: "pay-run", ownerId: null,
    how: [], fix: { kind: "steps" }, pay: true,
    record: { href: hrefOf("pay-run", "fix"), label: "Open the Fix step" },
    facts: [{ label: "Pay run cut-off", value: "Cut-off for the run",
      iso: d.payCalendar().cutOff }] };
}

const KIND_WORD: Record<Approval["kind"], string> = { leave: "Time off",
  expense: "Expense claim", "pay-run": "Pay run sign-off",
  overtime: "Overtime", access: "Access request" };

const KIND_WHY: Record<Approval["kind"], string> = {
  leave: "Until it is decided the person cannot plan, and the crew " +
    "calendar shows a gap.",
  expense: "Until it is signed off the claim is not paid with the run.",
  "pay-run": "Pay is held until the run is signed off; the salary file " +
    "is made only after that.",
  overtime: "Accepting records the decision. It changes pay only if the " +
    "company's policy says so.",
  access: "The person waits for access until every step has signed.",
};

const KIND_KEY: Record<Approval["kind"], string | null> = {
  leave: "leave", expense: "expense", "pay-run": "pay-run",
  overtime: null, access: "access" };

/** The approval an id names: its own id, or the record it decides. */
export function approvalOf(c: Ctx, id: string): Approval | undefined {
  const all = approvalItems(c.d, c.s);
  return all.find((a) => a.id === id) ??
    all.find((a) => a.subjectId === id);
}

/** A decision, with the buttons for the one who may decide. */
export function decisionModel(c: Ctx, a: Approval, type:
  ItemModel["type"]): ItemModel {
  const { d, s } = c;
  const v = verdictOf(s, a);
  const who = a.employeeId ?? a.makerId;
  const run = a.kind === "pay-run";
  const fix: Fix = run || a.kind === "access" ? { kind: "steps" }
    : { kind: "decide", approval: a };
  return { type, id: a.id, label: KIND_WORD[a.kind],
    keys: a.subjectId === undefined ? [] : [a.subjectId],
    title: run ? "Sign off the October pay run" : a.title.en,
    what: run ? "The run is prepared and waits for the General manager."
      : `${KIND_WORD[a.kind]} for ${nameOf(d, who)}: ${a.title.en}.`,
    why: KIND_WHY[a.kind],
    since: { iso: a.requestedOn, word: "Asked on" },
    state: v === undefined ? "open" : "done", stateWord: v === undefined
      ? "Waiting for a decision" : v === "approve" ? "Signed off"
        : "Declined",
    personId: a.employeeId, involves: [a.makerId, a.checkerId, ...(
      a.employeeId === null ? [] : [a.employeeId])],
    ownerKey: KIND_KEY[a.kind], ownerId: a.checkerId,
    how: run ? ["Fix every problem before sign-off first.",
      "Open the sign-off step and read the figures.",
      "Sign off, or send it back with a reason."]
      : ["Read who asked and what for.", "Sign off or decline below.",
        "You can take the decision back from the toast or the history."],
    fix, record: { href: approvalHref(a), label: run ? "Open the " +
      "sign-off step" : "Open the record" },
    pay: a.kind === "pay-run" || a.kind === "expense",
    facts: [{ label: "Asked", value: `Asked by ${nameOf(d, a.makerId)}`,
      iso: a.requestedOn }] };
}

export const decision: Resolver = (c, id) => {
  const a = approvalOf(c, id);
  return a === undefined ? null : decisionModel(c, a, "decision");
};

/** An expense claim, an overtime booking or a leave request. */
export const approvalKind = (kind: Approval["kind"], type:
  ItemModel["type"]): Resolver => (c, id) => {
  const a = approvalOf(c, id);
  if (a !== undefined && a.kind === kind) return decisionModel(c, a, type);
  return kind === "leave" ? leaveRequest(c, id) : null;
};

/** A leave request with no open decision (booked, declined, taken). */
function leaveRequest(c: Ctx, id: string): ItemModel | null {
  const { d, s } = c;
  const r = leaveRows(d, s).find((x) => x.id === id);
  if (r === undefined) return null;
  const word = r.state === "waiting" ? "Waiting for a decision"
    : r.state === "booked" ? "Booked" : r.state === "declined"
      ? "Declined" : "Withdrawn";
  return { type: "leave", id, label: "Time off",
    title: `Time off: ${nameOf(d, r.employeeId)}`,
    what: `${r.startDate} to ${r.endDate}. ${r.reason.en}`.trim(),
    why: "It changes the balance and the team's calendar.",
    since: { iso: r.startDate, word: "Starts" },
    state: r.state === "waiting" ? "open" : "done", stateWord: word,
    personId: r.employeeId, involves: [r.employeeId, r.approverId],
    ownerKey: "leave", ownerId: r.approverId,
    how: ["Open Time off to see the request in its calendar."],
    fix: { kind: "steps" }, record: { href: hrefOf("time-off"),
      label: "Open Time off" }, pay: false,
    facts: [{ label: "Starts", value: "First day away",
      iso: r.startDate }] };
}

/** An unusual figure the checks found (a net that swung, a double). */
export const anomaly: Resolver = (c, id) => {
  const { d, s } = c;
  const f = d.checks.anomalies(Object.keys(s.ibans)).findings.find((x) =>
    x.id === id);
  if (f === undefined) return null;
  const mark = s.checkMarks[f.id];
  return { type: "anomaly", id, label: "Unusual figure",
    title: `${f.ruleLabel}: ${f.name}`, what: f.what,
    why: "A figure that moved without a clear reason is easier to " +
      "explain now than after the run is signed off.",
    since: { iso: d.payCalendar().cutOff, word: "Found on the pay run " +
      "cut-off" },
    state: mark === undefined ? "open" : "done",
    stateWord: mark === undefined ? "To check" : mark.mark === "expected"
      ? "Expected" : "Reviewed",
    personId: f.employeeId, involves: [f.employeeId],
    ownerKey: "pay-run", ownerId: null,
    how: ["Open the checks and read the figures beside the finding.",
      "Mark it reviewed if you have looked, or expected if it is right.",
      "Either mark can be taken back."],
    fix: { kind: "check", id: f.id, personId: f.employeeId },
    record: { href: hrefOf("reports", "anomalies"),
      label: "Open the checks" }, pay: true,
    facts: [{ label: "Month checked", value: f.departmentText }] };
};
