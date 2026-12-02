import type { Make as KernelMake } from "../kernel/define";
import type { AuditAddition } from "./audit-state";
import type { Approval, DemoData } from "./data/types";
import { accessChains, STAGE_WORD } from "./access-chain";
import { approvalItems } from "./approvals";
import { gapAudit } from "./audit-gaps";
import { bonusIdFor } from "./bonus-state";
import type { SandboxDraftSpec } from "./sandbox-state";
import type { Action, DemoState } from "./state";
import { personFor } from "./time-off";
import { registry } from "../kernel/registry";
import { isPayApproval } from "../payfx/decisions";
import { markNote, routeNote } from "../workflow/audit";

/**
 * The audit trail entry an action in the demo adds (or null). Pure:
 * the provider appends it next to the action, so every step that
 * matters (an IBAN, a sign off, leave, signing, a rule) writes one
 * line with who did it and what. Nothing here shows an amount or an
 * IBAN. An undo is a new entry too: the trail is append only.
 */
export function auditFor(a: Action, s: DemoState, d: DemoData):
  AuditAddition | null {
  const on = d.payCalendar().asOf;
  // A seat holder (the Finance officer) acts as themselves, not as the
  // role's persona (LEDGER 24bf).
  const actorId = s.meId ?? personFor(d, s.role);
  const who = d.employee(actorId).name.en;
  const nameOf = (id: string): string => d.employee(id).name.en;
  const make = (action: string, area: AuditAddition["area"],
    subject: AuditAddition["subject"], summary: string): AuditAddition =>
    ({ action, area, actorId, on, subject: withItem(subject, d),
      summary });
  const emp = (id: string): AuditAddition["subject"] =>
    ({ kind: "employee", id, label: nameOf(id) });
  // Modules write their own lines (kernel/define.ts `audit`).
  const own = registry().audit().get(a.type);
  if (own !== undefined) return own.handle(a, { s, d, make, who });
  switch (a.type) {
    case "iban": return make("pay.iban-saved", "pay",
      { ...emp(a.employeeId), type: "pay-issue" },
      `${who} saved a bank account for ${nameOf(a.employeeId)}.`);
    case "unset-iban": return make("pay.iban-cleared", "pay",
      { ...emp(a.employeeId), type: "pay-issue" },
      `${who} cleared the bank account for ${nameOf(a.employeeId)}.`);
    case "decide":
    case "undecide": return decision(a, s, d, make, who);
    case "time-decide": return make(a.verdict === "accept"
      ? "time.overtime-accepted" : "time.overtime-declined", "time",
    { kind: "approval", id: a.id, label: "Overtime" },
    `${who} ${a.verdict === "accept" ? "accepted" : "declined"} ` +
      "overtime." + (a.verdict === "decline" ? GIVEN : ""));
    case "request-leave": return make("time.leave-requested", "time",
      emp(a.draft.employeeId), `${nameOf(a.draft.employeeId)} asked ` +
      "for time off.");
    case "withdraw-leave":
    case "restore-leave": return make(a.type === "withdraw-leave"
      ? "time.leave-withdrawn" : "time.leave-restored", "time",
    { kind: "leave-request", id: a.id, label: "Time off request" },
    `${who} ${a.type === "withdraw-leave" ? "withdrew" : "restored"} a ` +
      "time off request.");
    case "esign": return esign(a.entry, d, make);
    case "req-new": {
      if (a.draft.kind === "access") {
        const role = d.requests.requestableRoles.find((x) =>
          x.id === a.draft.values["role"])?.label ?? "a role";
        return make("access.request-raised", "access",
          emp(a.draft.employeeId), `${nameOf(a.draft.employeeId)} asked ` +
          `for access or a role change: ${role}. Line manager, HR and ` +
          "IT sign it.");
      }
      const line = a.draft.kind === "ticket" ? a.draft.values["line"] : "";
      const who2 = nameOf(a.draft.employeeId);
      if (a.draft.kind === "profile") {
        return make("people.details-change-asked", "people",
          emp(a.draft.employeeId), `${who2} asked HR to change their ` +
          "details.");
      }
      if (a.draft.kind === "travel") {
        return make("people.air-ticket-asked", "people",
          emp(a.draft.employeeId), `${who2} asked for an air ticket.`);
      }
      return line === undefined || line === ""
        ? make("people.hr-question-asked", "people",
          emp(a.draft.employeeId), `${who2} asked HR a question.`)
        : make("people.payslip-question-asked", "people",
          emp(a.draft.employeeId), `${who2} asked HR about a payslip ` +
          `line: ${line}.`);
    }
    case "req-withdraw": return make("people.request-withdrawn", "people",
      emp(a.employeeId), `${nameOf(a.employeeId)} took back a change of ` +
      `details (${a.field}) so that a replacement can be sent.`);
    case "req-chain-step":
    case "req-chain-undo": return chainStep(a, s, d, make, who);
    case "paper-decline": return make("people.paper-declined", "people",
      { kind: "request", id: a.id, label: "Staff request" },
      `${who} declined a staff request.` + GIVEN);
    case "req-decline": return make("people.request-declined", "people",
      { kind: "request", id: a.id, label: "Request" },
      `${who} declined a request.` + GIVEN);
    case "req-new-undo": {
      const r = s.reqMade.find((x) => x.id === a.id);
      const line = r?.kind === "ticket" ? r.values["line"] : undefined;
      if (r === undefined || r.kind === "access") return null;
      return line === undefined || line === ""
        ? make("people.request-withdrawn", "people", emp(r.employeeId),
          `${nameOf(r.employeeId)} took back a ` +
          `${{ profile: "request to change details", travel:
            "request for an air ticket", ticket: "question to HR" }[
            r.kind]}.`)
        : make("people.payslip-question-withdrawn", "people",
          emp(r.employeeId), `${nameOf(r.employeeId)} withdrew a ` +
          `payslip question: ${line}.`);
    }
    case "ask-new":
    case "ask-mark":
    case "ask-unmark":
    case "ask-print":
    case "signing-edit":
    case "signing-undo":
    case "template-save":
    case "template-undo": return askAudit(a, s, make, who, nameOf);
    case "policy-ack":
    case "policy-unack": {
      const p = d.policies.byId(a.policyId);
      const ack = a.type === "policy-ack";
      return make(ack ? "people.policy-acknowledged"
        : "people.policy-ack-undone", "people", { kind: "policy",
        id: a.policyId, label: p?.title ?? "Policy" },
      `${who} ${ack ? "acknowledged" : "took back the acknowledgement of"}` +
        ` ${p?.title ?? "a policy"}.`);
    }
    case "task-assign": return make("time.task-assigned", "time",
      emp(a.draft.assigneeId), `${who} gave ${nameOf(a.draft.assigneeId)}` +
      ` a task: ${a.draft.title}.`);
    case "task-unassign":
    case "task-mark-done":
    case "task-reopen":
    case "task-comment": {
      const t = s.tasksMade.find((x) => x.id === (a.type === "task-comment"
        ? a.taskId : a.id));
      const what = t?.title ?? "a task";
      const subject = { kind: "task", id: t?.id ?? "", label: what };
      const verb = { "task-unassign": "took back", "task-mark-done":
        "marked done", "task-reopen": "reopened", "task-comment":
        "commented on" }[a.type];
      return make(`time.${a.type}`, "time", subject,
        `${who} ${verb} the task ${what}.`);
    }
    case "swap-ask": return make("time.swap-asked", "time",
      emp(a.draft.fromId), `${nameOf(a.draft.fromId)} asked to ` +
      `${a.draft.kind === "swap" ? "swap" : "be covered for"} a shift ` +
      `with ${nameOf(a.draft.toId)}.`);
    case "swap-ask-undo":
    case "swap-undecide": return make(`time.${a.type}`, "time",
      { kind: "swap", id: a.id, label: "Shift swap" },
      `${who} took back a shift swap step.`);
    case "swap-decide": return make(a.verdict.verdict === "accept"
      ? "time.swap-accepted" : "time.swap-declined", "time",
    { kind: "swap", id: a.id, label: "Shift swap" }, `${who} ` +
      `${a.verdict.verdict === "accept" ? "accepted" : "declined"} a ` +
      "shift swap." + (a.verdict.verdict === "decline" ? GIVEN : ""));
    // Messages: only announcements and their acknowledgements leave a
    // line, and never their words. Private chats leave nothing at all,
    // not even who wrote to whom (privacy by design).
    case "chat-send": {
      const conv = d.messages.seed().conversations.find((x) =>
        x.id === a.message.conversationId);
      return conv?.kind !== "announcements" ? null
        : make("people.announcement-posted", "people", { kind:
          "announcement", id: a.message.id, label: "Announcement" },
        `${who} posted an announcement to ` +
          `${a.message.audience?.label ?? "everyone"}.`);
    }
    case "chat-ack": return make("people.announcement-acknowledged",
      "people", { kind: "announcement", id: a.messageId,
        label: "Announcement" }, `${who} acknowledged an announcement.`);
    case "chat-start": {
      // A chat that reaches another entity of the group is on the trail
      // (the person and entity only, never pay).
      const n = a.conv.memberIds.filter((x) => x.startsWith("grp-"));
      return n.length === 0 ? null : make("people.chat-across-entities",
        "people", { kind: "chat", id: a.conv.id,
          label: "Chat across entities" },
        `${who} started a chat with ${n.length === 1 ? "a colleague" :
          "colleagues"} in another entity of the group.`);
    }
    case "chat-read":
    case "chat-vote": return null;
    case "rule-edit": return make("setup.rule-changed", "setup",
      { kind: "rule", id: a.edit.key, label: a.edit.what },
      `${who} changed a rule: ${a.edit.what}.`);
    case "rule-undo": return make("setup.rule-change-undone", "setup",
      { kind: "rule", id: String(a.id), label: "Rule change" },
      `${who} undid a rule change.`);
    case "connect-edit": return make("setup.connection-changed", "setup",
      { kind: "connection", id: a.edit.key, label: a.edit.what },
      `${who} changed a connection: ${a.edit.what}.`);
    case "access-signoff": return make("access.review-signed-off",
      "access", { kind: "review", id: "access", label: "Access review" },
      `${who} signed off the access review.`);
    case "access-unsign": return make("access.review-sign-off-undone",
      "access", { kind: "review", id: "access", label: "Access review" },
      `${who} took back the access review sign-off.`);
    case "salary-hold": return make("pay.salary-held", "pay",
      emp(a.hold.employeeId), `${who} held the pay of ` +
      `${nameOf(a.hold.employeeId)}.`);
    case "salary-release": return make("pay.salary-released", "pay",
      emp(a.employeeId), `${who} released the pay of ` +
      `${nameOf(a.employeeId)}.`);
    case "plan-signoff": return make("pay.plan-signed-off", "pay",
      { kind: "plan", id: "pay-plan", label: "Pay plan" },
      `${who} signed off the pay plan.`);
    case "bonus-new":
    case "bonus-remove":
    case "bonus-send":
    case "bonus-unsend":
    case "bonus-decide":
    case "bonus-undecide": return bonus(a, s, make, who);
    case "commission-prepare":
    case "commission-unprepare":
    case "commission-decide":
    case "commission-undecide": return commission(a, make, who);
    case "check-mark": return make(`pay.check-${a.note.mark}`, "pay",
      { kind: "check", id: a.id, label: "Anomaly check" },
      `${who} marked a check on ${nameOf(a.employeeId)} as ` +
      `${a.note.mark === "reviewed" ? "reviewed" : "expected"}.`);
    case "check-unmark": return make("pay.check-mark-undone", "pay",
      { kind: "check", id: a.id, label: "Anomaly check" },
      `${who} took back a mark on a check on ${nameOf(a.employeeId)}.`);
    case "sandbox-save": return make("pay.sandbox-plan-saved", "pay",
      SANDBOX, `${who} saved a draft pay plan from the sandbox: ` +
      `${sandboxWhat(a.plan.draft)}.`);
    case "sandbox-unsave": return make("pay.sandbox-plan-removed", "pay",
      SANDBOX, `${who} removed a draft pay plan from the sandbox.`);
    case "sandbox-discard": return make("pay.sandbox-discarded", "pay",
      SANDBOX, `${who} discarded a sandbox draft: ` +
      `${sandboxWhat(a.draft)}.`);
    case "sandbox-restore": return make("pay.sandbox-discard-undone",
      "pay", SANDBOX, `${who} took back the discard of a sandbox draft: ` +
      `${sandboxWhat(a.draft)}.`);
    case "ref-mark": return make("people.referral-marked-payable",
      "people", { kind: "referral", id: a.mark.rowId,
        label: a.mark.label },
      `${who} marked ${a.mark.label} payable, as a draft for the next ` +
      "run.");
    case "ref-unmark": return make("people.referral-mark-undone",
      "people", { kind: "referral", id: a.rowId, label: a.label },
      `${who} took back the payable mark on ${a.label}.`);
    case "hiring-raise":
    case "hiring-raise-undo":
    case "hiring-step":
    case "hiring-step-undo":
    case "hiring-message":
    case "hiring-message-undo":
    case "hiring-edit":
    case "hiring-edit-undo":
    case "budget-ask":
    case "budget-ask-undo":
    case "budget-decide":
    case "budget-undecide": return hiring(a, s, d, make, who);
    // A draft is the person's own until it is sent: no trail line.
    case "hiring-draft-save":
    case "hiring-draft-clear": return null;
    default: return gapAudit(a, { s, d, make, who });
  }
}

const SANDBOX = { kind: "plan", id: "sandbox",
  label: "Pay-structure sandbox" };

/** What a draft is about, in words with no amount in them. */
function sandboxWhat(d: SandboxDraftSpec): string {
  const who = d.grade === null ? "everyone" : `grade G${d.grade}`;
  return d.kind === "housing-raise" ? `housing allowance for ${who}`
    : d.kind === "new-allowance" ? `a new allowance for ${who}`
      : "overtime rates";
}

type HiringAct = Exclude<Extract<Action, { type: `hiring-${string}` |
  `budget-${string}` }>, { type: `hiring-draft-${string}` }>;

const STEP_CODE: Record<string, [string, string]> = {
  "with-hr": ["sent-again", "sent again"],
  "with-gm": ["sent-for-sign-off", "sent for sign-off"],
  open: ["signed-off", "signed off"], changes: ["changes-asked",
    "asked for changes to"], declined: ["declined", "declined"],
  "on-hold": ["put-on-hold", "put on hold"],
  withdrawn: ["withdrawn", "withdrew"], filled: ["filled", "marked filled"],
};

/** Hiring requests and budgets: one line each, never an amount. */
function hiring(a: HiringAct, s: DemoState, d: DemoData, make: Make,
  who: string): AuditAddition {
  const reqTitle = (id: string): string =>
    d.hiring.requests().find((r) => r.id === id)?.title ??
    d.hiring.jobTitle(s.hiringNew.find((x) => x.id === id)?.jobKey ?? "");
  const req = (id: string) => ({ kind: "hiring-request", id,
    label: `Hiring request, ${reqTitle(id)}` });
  const askOf = (id: string) => s.budgetAsks.find((x) => x.id === id);
  const budTitle = (budgetId: string | null, jobKey = ""): string =>
    d.hiring.budget().find((b) => b.id === budgetId)?.title ??
    d.hiring.jobTitle(jobKey);
  const askTitle = (id: string): string => {
    const x = askOf(id);
    const seed = d.hiring.budgetAsks().find((y) => y.id === id);
    return budTitle(x?.budgetId ?? seed?.budgetId ?? null, x?.jobKey);
  };
  const bud = (id: string, title: string) => ({ kind: "budget", id,
    label: `Hiring budget, ${title}` });
  switch (a.type) {
    case "hiring-raise": {
      const id = `hreq-new-${s.nextHiring}`;
      const t = d.hiring.jobTitle(a.draft.jobKey);
      return make("people.hiring-request-raised", "people",
        { kind: "hiring-request", id, label: `Hiring request, ${t}` },
        `${who} raised a hiring request for ${t}.`);
    }
    case "hiring-raise-undo": return make("people.hiring-request-undone",
      "people", req(a.id), `${who} took back the hiring request for ` +
      `${reqTitle(a.id)}.`);
    case "hiring-step": {
      const [code, verb] = a.step.from === "on-hold" &&
        a.step.to !== "withdrawn" ? ["resumed", "resumed"]
        : STEP_CODE[a.step.to] ?? ["changed", "changed"];
      return make(`people.hiring-${code}`, "people", req(a.step.requestId),
        `${who} ${verb} the hiring request for ` +
        `${reqTitle(a.step.requestId)}.`);
    }
    case "hiring-step-undo": {
      const st = s.hiringSteps.find((x) => x.id === a.id);
      const id = st?.requestId ?? "";
      return make("people.hiring-step-undone", "people", req(id),
        `${who} undid a step on the hiring request for ${reqTitle(id)}.`);
    }
    case "hiring-message": return make("people.hiring-message", "people",
      req(a.message.requestId), `${who} wrote in the hiring request for ` +
      `${reqTitle(a.message.requestId)}.`);
    case "hiring-message-undo": {
      const id = s.hiringMessages.find((x) => x.id === a.id)?.requestId
        ?? "";
      return make("people.hiring-message-removed", "people", req(id),
        `${who} took back a message on the hiring request for ` +
        `${reqTitle(id)}.`);
    }
    case "hiring-edit": return make("people.hiring-request-edited",
      "people", req(a.edit.requestId), `${who} edited the hiring request ` +
      `for ${reqTitle(a.edit.requestId)}.`);
    case "hiring-edit-undo": {
      const id = s.hiringEdits.find((x) => x.id === a.id)?.requestId ?? "";
      return make("people.hiring-edit-undone", "people", req(id),
        `${who} undid an edit to the hiring request for ${reqTitle(id)}.`);
    }
    case "budget-ask": {
      const t = budTitle(a.ask.budgetId, a.ask.jobKey);
      const id = `bask-new-${s.nextHiring}`;
      return a.ask.kind === "add"
        ? make("people.budget-position-added", "people", bud(id, t),
          `${who} added and signed off a budgeted position for ${t}.`)
        : a.ask.role === "gm" ? make("people.budget-changed", "people",
          bud(id, t), `${who} changed and signed off the hiring budget ` +
          `for ${t}.`)
          : make("people.budget-change-asked", "people", bud(id, t),
            `${who} asked to change the hiring budget for ${t}.`);
    }
    case "budget-ask-undo": return make("people.budget-ask-undone",
      "people", bud(a.id, askTitle(a.id)), `${who} took back a hiring ` +
      `budget change for ${askTitle(a.id)}.`);
    case "budget-decide": {
      const ok = a.decision.verdict === "signed-off";
      return make(`people.budget-${ok ? "signed-off" : "declined"}`,
        "people", bud(a.decision.askId, askTitle(a.decision.askId)),
        `${who} ${ok ? "signed off" : "declined"} a hiring budget change ` +
        `for ${askTitle(a.decision.askId)}.` + (ok ? "" : GIVEN));
    }
    case "budget-undecide": return make("people.budget-decision-undone",
      "people", bud(a.askId, askTitle(a.askId)), `${who} took back the ` +
      `decision on a hiring budget change for ${askTitle(a.askId)}.`);
  }
}

type Make = KernelMake;

/** Bonus runs: one entry per step and per undo; never an amount. */
function bonus(a: Extract<Action, { type: `bonus-${string}` }>,
  s: DemoState, make: Make, who: string): AuditAddition {
  const id = a.type === "bonus-new" ? bonusIdFor(s) : a.id;
  const label = a.type === "bonus-new" ? a.draft.label
    : s.bonusRuns.find((r) => r.id === id)?.label ?? "Bonus run";
  const subject = { kind: "bonus-run", id, label };
  const [code, text] = ((): [string, string] => {
    switch (a.type) {
      case "bonus-new": return ["bonus-prepared", "prepared"];
      case "bonus-remove": return ["bonus-removed", "removed the draft of"];
      case "bonus-send": return ["bonus-sent", "sent for sign-off"];
      case "bonus-unsend": return ["bonus-send-taken-back",
        "took back from sign-off"];
      case "bonus-decide": return a.decision.verdict === "signed"
        ? ["bonus-signed-off", "signed off"] : ["bonus-declined",
          "declined"];
      case "bonus-undecide": return ["bonus-decision-undone",
        "took back the decision on"];
    }
  })();
  return make(`pay.${code}`, "pay", subject,
    `${who} ${text} the bonus run: ${label}.` +
    (a.type === "bonus-decide" && a.decision.verdict === "declined"
      ? GIVEN : ""));
}

/** Commission statements: one entry per step and per undo. */
function commission(a: Extract<Action, { type: `commission-${string}` }>,
  make: Make, who: string): AuditAddition {
  const subject = { kind: "commission-month", id: a.month,
    label: "Sales commission statements" };
  const [code, text] = ((): [string, string] => {
    switch (a.type) {
      case "commission-prepare": return ["commission-prepared",
        "prepared"];
      case "commission-unprepare": return ["commission-unprepared",
        "took back"];
      case "commission-decide": return a.decision.verdict === "signed"
        ? ["commission-signed-off", "signed off"]
        : ["commission-declined", "declined"];
      case "commission-undecide": return ["commission-decision-undone",
        "took back the decision on"];
    }
  })();
  return make(`pay.${code}`, "pay", subject,
    `${who} ${text} the sales commission statements.` +
    (a.type === "commission-decide" && a.decision.verdict === "declined"
      ? GIVEN : ""));
}

/** A signature on an access request (or one taken back), naming the
 * stage: line manager, HR or IT (access-chain.ts). */
function chainStep(a: Extract<Action, { type: "req-chain-step" |
  "req-chain-undo" }>, s: DemoState, d: DemoData, make: Make,
who: string): AuditAddition | null {
  const r = accessChains(d, s).find((x) => x.id === a.id);
  if (r === undefined) return null;
  const subject = { kind: "access-request", id: a.id,
    label: `Access request, ${r.roleLabel}` };
  const of = nameOfReq(d, r.employeeId);
  if (a.type === "req-chain-undo") {
    return make("access.request-signature-undone", "access", subject,
      `${who} took back their step on ${of} access request.`);
  }
  const n = r.chain.next;
  const stage = n === null ? "" : ` as ${STAGE_WORD[n.stage]}`;
  const at = `step ${String(r.chain.steps.length + 1)} of ` +
    String(r.chain.signers.length);
  const ok = a.step.status === "signed";
  return make(ok ? "access.request-signed" : "access.request-declined",
    "access", subject, `${who} ${ok ? "signed" : "declined"} ${of} ` +
    `access request for ${r.roleLabel}${stage} (${at}).` +
    (ok ? "" : GIVEN));
}

const nameOfReq = (d: DemoData, id: string): string =>
  `${d.employee(id).name.en}'s`;

const CODES: Record<string, [string, string, string, string]> = {
  "pay-run": ["payrun", "signed off", "the pay run", "pay"],
  leave: ["leave", "booked", "time off", "time"],
  expense: ["expense", "signed off", "an expense claim", "pay"] };

/** Said when a decision names no item this file knows (never "leave"). */
const OTHER: [string, string, string, string] = ["decision",
  "signed off", "a request", "people"];

const PAY_WORD: Record<string, string> = { loan: "a loan",
  advance: "a salary advance", revision: "a salary change",
  correction: "a pay correction", settlement: "a settlement" };

/** What a request made in the demo is (its own approval id: "more-ap-N",
 * "pay-ap-N", "fin-ap-N"), the person it is for and the words it takes. */
function sessionItem(s: DemoState, id: string): {
  words: [string, string, string, string]; employeeId: string | null;
  name: string | null; label: string } | null {
  const hire = s.newHires.find((x) => x.approvalId === id);
  if (hire !== undefined) {
    return { words: ["hire", "signed off", "the new employee record",
      "people"], employeeId: null, name: hire.name,
    label: `New employee, ${hire.name}` };
  }
  const fix = s.timeFixes.find((x) => x.approvalId === id);
  if (fix !== undefined) {
    return { words: ["correction", "booked", "a time card correction",
      "time"], employeeId: fix.employeeId, name: null,
    label: "Time card correction" };
  }
  const cover = s.covers.find((x) => x.approvalId === id);
  if (cover !== undefined) {
    return { words: ["cover", "signed off", "a request for cover", "time"],
      employeeId: cover.approverId, name: null, label: "Cover" };
  }
  const pay = s.payRequests.find((x) => x.approvalId === id);
  if (pay !== undefined) {
    return { words: ["payrequest", "signed off", PAY_WORD[pay.kind] ??
      "a pay request", "pay"], employeeId: pay.employeeId, name: null,
    label: "Pay request" };
  }
  const grant = s.grants.find((x) => x.approvalId === id);
  return grant === undefined ? null : { words: ["leavegrant",
    "signed off", "a one-off leave grant", "time"],
  employeeId: grant.employeeId, name: null, label: "Leave grant" };
}

/** A leave decline says that a reason was given, never what it said. */
function declinedLeave(id: string, s: DemoState, d: DemoData, make: Make,
  who: string): AuditAddition {
  const item = approvalItems(d, s).find((x) => x.id === id);
  const forId = item?.employeeId ?? item?.makerId;
  const forName = forId === undefined ? ""
    : ` for ${d.employee(forId).name.en}`;
  return make("leave.declined", "time",
    { kind: "approval", id, label: "Time off request" },
    `${who} declined time off${forName}. A reason was given.`);
}

/** Every decline says that a reason was given, never what it said. */
const GIVEN = " A reason was given.";

function decision(a: Extract<Action, { type: "decide" | "undecide" }>,
  s: DemoState, d: DemoData, make: Make, who: string): AuditAddition {
  const declined = a.type === "decide" && a.verdict === "decline";
  const hire = s.newHires.find((x) => x.approvalId === a.id);
  if (hire !== undefined) {
    const subject = { kind: "approval", id: a.id,
      label: `New employee: ${hire.name}` };
    if (a.type === "undecide") {
      return make("people.hire-decision-undone", "people", subject,
        `${who} took back the decision on the new employee ` +
        `${hire.name}.`);
    }
    const ok = a.verdict === "approve";
    return make(`people.hire-${ok ? "signed-off" : "declined"}`, "people",
      subject, `${who} ${ok ? "signed off" : "declined"} the new ` +
      `employee record for ${hire.name}.` + (declined ? GIVEN : ""));
  }
  const item: Approval | undefined = approvalItems(d, s)
    .find((x) => x.id === a.id);
  if (item?.kind === "leave" && declined) {
    return declinedLeave(a.id, s, d, make, who);
  }
  if (item !== undefined && isPayApproval(item.id)) {
    const ok = a.type === "decide" && a.verdict === "approve";
    return make(a.type === "undecide" ? "pay.request-decision-undone"
      : ok ? "pay.request-signed-off" : "pay.request-declined", "pay",
    { kind: "approval", id: a.id, label: item.title.en },
    a.type === "undecide" ? `${who} took back the decision on ` +
      `${item.title.en}.` : `${who} ` +
      `${ok ? "signed off" : "declined"} ${item.title.en}.` +
      (declined ? GIVEN : ""));
  }
  const mine = sessionItem(s, a.id);
  const [code, yes, what, area] = mine?.words ?? (item === undefined
    ? OTHER : CODES[item.kind] ?? OTHER);
  const subject = { kind: "approval", id: a.id,
    label: mine?.label ?? item?.title.en ?? "Decision" };
  const area2 = area as AuditAddition["area"];
  if (a.type === "undecide") {
    return make(`${code}.decision-undone`, area2, subject,
      `${who} took back the decision on ${what}.`);
  }
  const ok = a.verdict === "approve";
  const forId = mine === null ? item?.employeeId : mine.employeeId;
  const forName = mine?.name ?? (forId ? d.employee(forId).name.en : null);
  return make(`${code}.${ok ? "signed-off" : "declined"}`, area2, subject,
    `${who} ${ok ? yes : "declined"} ${what}` +
    (forName ? ` for ${forName}.` : ".") + (declined ? GIVEN : ""));
}

function esign(e: Extract<Action, { type: "esign" }>["entry"],
  d: DemoData, make: Make): AuditAddition {
  const doc = d.esign.docs().find((x) =>
    x.id === (e.kind === "remind" ? e.target : e.docId));
  const subject = { kind: "document", id: doc?.id ??
    (e.kind === "remind" ? e.target : e.docId),
  label: doc?.title ?? "Joining pack" };
  const act = e.kind === "sign" ? (e.verdict === "signed" ? "signed"
    : "declined to sign") : e.kind === "undo" ? "took back a signature on"
    : "sent a signing reminder for";
  const code = e.kind === "sign" ? `people.document-${e.verdict}`
    : e.kind === "undo" ? "people.signature-undone"
      : "people.signing-reminder";
  return make(code, "people", subject, `${e.name} ${act} ` +
    `${subject.label}.`);
}

/** The item page type an audit subject kind belongs to. */
const ITEM_OF_KIND: Record<string, string> = {
  approval: "decision", "leave-request": "leave",
  "hiring-request": "hiring-request", document: "document",
  check: "anomaly", issue: "pay-issue", budget: "hiring-request",
};

/**
 * Names the item page and the person an entry concerns (the subject's
 * `type` and `personId`), so an item page can build its history from
 * the trail. An employee subject is the person; the item type follows
 * the kind. Already set by the caller: kept. Outside the hash.
 */
export function withItem(sub: AuditAddition["subject"], d: DemoData):
  AuditAddition["subject"] {
  const type = sub.type ?? ITEM_OF_KIND[sub.kind];
  const personId = sub.personId !== undefined ? sub.personId
    : sub.kind === "employee" ? sub.id
      : sub.kind === "approval" ? d.approvalsInbox().find((x) =>
        x.id === sub.id)?.employeeId ?? null : null;
  return { ...sub, ...(type === undefined ? {} : { type }),
    ...(personId === null || personId === undefined ? {} : { personId }) };
}


/**
 * The request catalogue's trail: a request sent, each step signed off,
 * returned or declined, an undo, a print of a ready letter, and every
 * change to the who-signs table or a template. A letter that shows pay
 * says so ("shows pay"), never the amount.
 */
function askAudit(a: Action, s: DemoState, make: Make, who: string,
  nameOf: (id: string) => string): AuditAddition | null {
  const ask = (id: string) => s.catAsks.find((x) => x.id === id);
  const subj = (id: string): AuditAddition["subject"] => {
    const x = ask(id);
    return { kind: "request", id, label: x === undefined ? "Request"
      : `${x.name}, ${nameOf(x.employeeId)}` };
  };
  const pay = (id: string): string => ask(id)?.showsPay === true
    ? " (shows pay)" : "";
  switch (a.type) {
    case "ask-new": {
      const x = a.draft;
      if (x.claim !== undefined) {
        return make("people.request-sent", "people", { kind: "request",
          id: x.templateId, label: `Expense claim, ${nameOf(x.employeeId)}` },
        `${who} sent an expense claim for ${nameOf(x.employeeId)}; it ` +
          `goes to ${x.chain.map((c) => c.name).join(", then ")}.` +
          routeNote(x.wf));
      }
      if (x.type.startsWith("it-")) {
        return make("time.it-request-sent", "time", { kind: "request",
          id: x.templateId, label: `${x.name}, ${nameOf(x.employeeId)}` },
        `${who} sent an IT request (${x.name.toLowerCase()}) for ` +
          `${nameOf(x.employeeId)}; it goes to ${x.chain.map((c) =>
            c.name).join(", then ")}.`);
      }
      return make("people.request-sent", "people", { kind: "request",
        id: x.templateId, label: `${x.name}, ${nameOf(x.employeeId)}` },
      `${who} sent a request for a ${x.name.toLowerCase()}` +
        `${x.showsPay ? " (shows pay)" : ""} for ${nameOf(x.employeeId)}` +
        `; it goes to ${x.chain.map((c) => c.name).join(", then ")}.`);
    }
    case "ask-mark": {
      const m = a.mark;
      if (m.verdict === "issued") {
        return make("people.letter-issued", "people", subj(m.askId),
          `${who} issued a letter to the employee${pay(m.askId)}.`);
      }
      const verb = { signed: "signed off", returned: "returned",
        declined: "declined", resent: "sent again",
        withdrawn: "withdrew", issued: "issued" }[m.verdict];
      // A decline says a reason was given; its text is never copied.
      const said = m.verdict === "declined" ? ". A reason was given"
        : m.comment === null ? "" : `: ${m.comment}`;
      return make(`people.request-${m.verdict}`, "people",
        subj(m.askId), `${who} ${verb} step ${m.order} of a ` +
        `request${pay(m.askId)}${markNote(ask(m.askId)?.wf)}${said}.`);
    }
    case "ask-unmark": return make("people.request-step-undone", "people",
      subj(a.askId), `${who} took back the last step on a request.`);
    case "ask-print": return make("people.letter-printed", "people",
      subj(a.askId), `${who} printed or downloaded a ready letter` +
      `${pay(a.askId)}.`);
    case "signing-edit": return make("setup.who-signs-changed", "setup",
      { kind: "who-signs", id: a.edit.type, label: a.edit.type },
      `${who} changed who signs: ${a.edit.what}.`);
    case "signing-undo": return make("setup.who-signs-undone", "setup",
      { kind: "who-signs", id: a.requestType, label: a.requestType },
      `${who} undid a change to who signs.`);
    case "template-save": return make("setup.template-saved", "setup",
      { kind: "template", id: a.edit.template.id,
        label: a.edit.template.name },
      `${who} ${a.edit.what}: ${a.edit.template.name}.`);
    case "template-undo": return make("setup.template-undone", "setup",
      { kind: "template", id: a.id, label: "Template" },
      `${who} undid a template change.`);
    default: return null;
  }
}
