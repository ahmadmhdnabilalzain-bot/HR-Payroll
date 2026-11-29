import type { AuditCtx } from "../kernel/define";
import type { AuditAddition } from "./audit-state";
import type { Action } from "./state";

/**
 * The audit lines for the actions that had none (the write-and-reflect
 * audit, section 5.3), one handler per action type. `auditFor`
 * (audit-actions.ts) calls this last, so a type a module writes for
 * itself, or one `auditFor` names, never reaches it.
 *
 * Rules every line follows: who did it and to whom, never an amount, an
 * IBAN or the words a person typed (a reason, a note, a reply); the
 * words "signed off", "booked" and "declined", never "approved"; an
 * undo is its own line (the trail is append only). Types that are
 * deliberately left out are listed with their reasons in
 * audit-exempt.ts; a test fails if a type is in neither place.
 */
type A<T extends Action["type"]> = Extract<Action, { type: T }>;
type Handlers = { [K in Action["type"]]?: (a: A<K>, c: AuditCtx) =>
  AuditAddition | null };

const nm = (c: AuditCtx, id: string): string => {
  try {
    return c.d.employee(id).name.en;
  } catch {
    return "someone";
  }
};

/** A status key as plain words (never the word "approved"). */
const word = (status: string): string => status.replace(/-/g, " ")
  .replace(/\bapproved\b/g, "signed off")
  .replace(/\brejected\b/g, "declined");

const sub = (kind: string, id: string, label: string, personId?: string):
  AuditAddition["subject"] => ({ kind, id, label,
  ...(personId === undefined ? {} : { personId }) });

const emp = (c: AuditCtx, id: string): AuditAddition["subject"] =>
  sub("employee", id, nm(c, id), id);

const PAY_KIND: Record<string, string> = { loan: "a loan",
  advance: "a salary advance", revision: "a salary change",
  correction: "a pay correction", settlement: "a settlement" };

const MOVE_OF = (key: string): [string, string] => {
  const [kind = "", ...rest] = key.split(":");
  const id = rest.join(":");
  return kind === "stage" ? ["candidate", id] : kind === "req" ? [
    "requisition", id] : kind === "offer" ? ["offer", id]
    : ["checklist", key];
};

const MOVE_WORD: Record<string, string> = { candidate: "a candidate",
  requisition: "a hiring requisition", offer: "an offer",
  checklist: "a joiner, transfer or ending checklist item" };

const GAPS = {
  // Base actions ---------------------------------------------------------
  resolve: (a, c) => issue(a.id, a.how === "reviewed" ? "reviewed"
    : "marked as renewed", "issue-" + (a.how === "reviewed" ? "reviewed"
    : "renewed"), c),
  reopen: (a, c) => issue(a.id, "reopened", "issue-reopened", c),
  // Pay ----------------------------------------------------------------
  "dues-set": (a, c) => c.make("pay.settlement-dues-added", "pay",
    emp(c, a.employeeId), `${c.who} added other dues to the settlement ` +
    `of ${nm(c, a.employeeId)}.`),
  "dues-undo": (a, c) => c.make("pay.settlement-dues-undone", "pay",
    emp(c, a.employeeId), a.previous === null
      ? `${c.who} took the other dues off the settlement of ` +
        `${nm(c, a.employeeId)}.`
      : `${c.who} took back a change to the other dues on the ` +
        `settlement of ${nm(c, a.employeeId)}.`),
  "fine-decide": (a, c) => c.make("pay.fine-decided", "pay",
    sub("fine", a.id, "Traffic fine"), a.decision.choice === "recover"
      ? `${c.who} chose to recover a traffic fine from the person.`
      : `${c.who} chose that the company pays a traffic fine.`),
  "fine-undo": (a, c) => c.make("pay.fine-decision-undone", "pay",
    sub("fine", a.id, "Traffic fine"),
    `${c.who} took back the decision on a traffic fine.`),
  "pay-request": (a, c) => c.make("pay.request-sent", "pay",
    emp(c, a.draft.employeeId), `${c.who} sent ` +
    `${PAY_KIND[a.draft.kind] ?? "a pay request"} for ` +
    `${nm(c, a.draft.employeeId)} for a decision.`),
  "pay-withdraw": (a, c) => payRequest(a.id, "took back", c),
  "pay-restore": (a, c) => payRequest(a.id, "restored", c),
  "prior-add": (a, c) => c.make("pay.prior-pay-added", "pay",
    emp(c, a.draft.employeeId), `${c.who} added pay from an earlier job ` +
    `for ${nm(c, a.draft.employeeId)}.`),
  "prior-check": (a, c) => prior(a.id, "checked", "checked", c),
  "prior-uncheck": (a, c) => prior(a.id, "check-undone",
    "took back the check on", c),
  "prior-undo": (a, c) => prior(a.id, "undone", "took back", c),
  // People: records and requests ----------------------------------------
  "more-hire": (a, c) => c.make("people.new-employee-sent", "people",
    sub("new-hire", `hire-new-${c.s.nextMore}`, a.draft.name),
    `${c.who} sent the new employee record for ${a.draft.name} for ` +
    "sign-off."),
  "more-hire-withdraw": (a, c) => hire(a.id, "took back", c),
  "more-hire-restore": (a, c) => hire(a.id, "restored", c),
  "more-fix": (a, c) => c.make("time.correction-asked", "time",
    emp(c, a.draft.employeeId), `${nm(c, a.draft.employeeId)} asked for ` +
    `a time card correction for ${a.draft.date}.`),
  "more-fix-withdraw": (a, c) => fix(a.id, "withdrew", c),
  "more-fix-restore": (a, c) => fix(a.id, "restored", c),
  "more-cover": (a, c) => c.make("time.cover-asked", "time",
    emp(c, a.draft.approverId), `${c.who} asked ` +
    `${nm(c, a.draft.coverId)} to decide for ` +
    `${nm(c, a.draft.approverId)} while they are away.`),
  "more-cover-withdraw": (a, c) => cover(a.id, "took back", c),
  "more-cover-restore": (a, c) => cover(a.id, "restored", c),
  "ending-new": (a, c) => c.make("people.ending-recorded", "people",
    emp(c, a.draft.employeeId), `${c.who} recorded the end of ` +
    `employment of ${nm(c, a.draft.employeeId)}.`),
  "ending-undo": (a, c) => {
    const e = c.s.newEndings.find((x) => x.id === a.id);
    return c.make("people.ending-undone", "people", e === undefined
      ? sub("ending", a.id, "End of employment")
      : emp(c, e.employeeId), `${c.who} took back the end of ` +
      `employment of ${e === undefined ? "a person" : nm(c, e.employeeId)}.`);
  },
  "staff-move-new": (a, c) => c.make("people.move-recorded", "people",
    emp(c, a.draft.employeeId), `${c.who} recorded a ` +
    `${a.draft.kind === "transfer" ? "transfer" : "return to the company"}` +
    ` for ${nm(c, a.draft.employeeId)}.`),
  "staff-move-undo": (a, c) => {
    const m = c.s.newMoves.find((x) => x.id === a.id);
    return c.make("people.move-undone", "people", m === undefined
      ? sub("move", a.id, "Transfer") : emp(c, m.employeeId),
    `${c.who} took back a ${m?.kind === "rejoin" ? "return to the " +
      "company" : "transfer"}${m === undefined ? "" : ` for ` +
      nm(c, m.employeeId)}.`);
  },
  "move-step": (a, c) => {
    const [kind, id] = MOVE_OF(a.key);
    const to = kind === "checklist" ? "done" : word(a.step.value);
    return c.make("people.move-step", "people", sub("move", id,
      MOVE_WORD[kind] ?? "A step"), `${c.who} set ${MOVE_WORD[kind] ??
      "a step"} to ${to}.`);
  },
  "move-undo": (a, c) => {
    const [kind, id] = MOVE_OF(a.key);
    return c.make("people.move-step-undone", "people", sub("move", id,
      MOVE_WORD[kind] ?? "A step"), `${c.who} took back a step on ` +
      `${MOVE_WORD[kind] ?? "a step"}.`);
  },
  "paper-step": (a, c) => c.make("people.paper-step", "people",
    sub("paper", a.id, "Staff paper"), `${c.who} set a staff request, ` +
    `letter or visa step to ${word(a.step.status)}.`),
  "paper-undo": (a, c) => c.make("people.paper-step-undone", "people",
    sub("paper", a.id, "Staff paper"),
    `${c.who} took back a step on a staff request, letter or visa case.`),
  "request-new": (a, c) => c.make("people.staff-request-raised", "people",
    emp(c, a.draft.employeeId), `${c.who} raised a staff request for ` +
    `${nm(c, a.draft.employeeId)}: ${a.draft.title}.`),
  "eid-show": (a, c) => c.make("people.emirates-id-shown", "people",
    emp(c, a.entry.employeeId), `${c.who} showed the Emirates ID number ` +
    `of ${nm(c, a.entry.employeeId)}.`),
  "req-reply": (a, c) => c.make("people.help-desk-reply", "people",
    sub("ticket", a.draft.ticketId, "Help desk request"),
    `${nm(c, a.draft.byId)} replied on a help desk request.`),
  "req-reply-undo": (a, c) => c.make("people.help-desk-reply-undone",
    "people", sub("ticket", a.id, "Help desk request"),
    `${c.who} took back a reply on a help desk request.`),
  "req-step": (a, c) => c.make("people.help-desk-step", "people",
    sub("ticket", a.id, "Help desk request"), `${c.who} set a help ` +
    `desk request to ${word(a.step.status)}.`),
  "req-undo": (a, c) => c.make("people.help-desk-step-undone", "people",
    sub("ticket", a.id, "Help desk request"),
    `${c.who} took back a step on a help desk request.`),
  "safety-mark": (a, c) => c.make("people.safety-marked", "people",
    sub("safety", a.key, "Safety item"),
    `${c.who} marked a safety item ${word(a.mark.status)}.`),
  "safety-unmark": (a, c) => c.make("people.safety-mark-undone", "people",
    sub("safety", a.key, "Safety item"),
    `${c.who} took back a mark on a safety item.`),
  "team-probation-send": (a, c) => c.make("people.probation-sent",
    "people", emp(c, a.draft.employeeId), `${c.who} sent a probation ` +
    `review of ${nm(c, a.draft.employeeId)} for a decision.`),
  "team-probation-withdraw": (a, c) => probation(a.id, "took back", c),
  "team-probation-decide": (a, c) => c.make("people.probation-decided",
    "people", probationSubject(a.id, c), `${c.who} ` +
    `${a.call === "confirm" ? "confirmed" : "extended"} the probation ` +
    `of ${probationName(a.id, c)}.`),
  "team-probation-undo": (a, c) => probation(a.id, "took back the " +
    "decision on", c),
  "team-remind": (a, c) => c.make("people.team-reminder", "people",
    sub("cycle", a.cycleId, "Review cycle"),
    `${c.who} sent a reminder to finish team reviews.`),
  "team-unremind": (a, c) => c.make("people.team-reminder-undone",
    "people", sub("cycle", a.cycleId, "Review cycle"),
    `${c.who} took back a reminder to finish team reviews.`),
  "verify-intake": (a, c) => c.make("people.paper-added", "people",
    emp(c, a.draft.employeeId), `${c.who} added a document to the file ` +
    `of ${nm(c, a.draft.employeeId)}.`),
  "verify-unintake": (a, c) => {
    const x = c.s.intakes.find((i) => i.id === a.id);
    return c.make("people.paper-add-undone", "people", x === undefined
      ? sub("document", a.id, "Document") : emp(c, x.employeeId),
    `${c.who} took back a document added to the file of ` +
      `${x === undefined ? "a person" : nm(c, x.employeeId)}.`);
  },
  "verify-withdraw": (a, c) => c.make("people.letter-code-withdrawn",
    "people", sub("letter", a.id, "Letter"),
    `${c.who} withdrew the check code of a letter.`),
  "verify-restore": (a, c) => c.make("people.letter-code-restored",
    "people", sub("letter", a.id, "Letter"),
    `${c.who} restored the check code of a letter.`),
  "plan-set": (a, c) => c.make("pay.plan-proposal", "pay",
    emp(c, a.employeeId), a.proposal === null
      ? `${c.who} cleared the pay-scale proposal for ` +
        `${nm(c, a.employeeId)}.`
      : `${c.who} proposed a pay-scale change for ` +
        `${nm(c, a.employeeId)}.`),
  "plan-unsign": (a, c) => c.make("pay.plan-sign-off-undone", "pay",
    sub("plan", a.id, "Pay plan"),
    `${c.who} took back a signed-off pay plan.`),
  "punch-match": (a, c) => c.make("time.punch-matched", "time",
    emp(c, a.employeeId), `${c.who} matched a clock punch to ` +
    `${nm(c, a.employeeId)}.`),
  "punch-unmatch": (a, c) => c.make("time.punch-unmatched", "time",
    sub("punch", a.id, "Clock punch"),
    `${c.who} took back the match of a clock punch.`),
  "time-undo": (a, c) => c.make("time.overtime-decision-undone", "time",
    sub("approval", a.id, "Overtime"),
    `${c.who} took back the decision on overtime.`),
  "finish-grant": (a, c) => c.make("time.leave-grant-asked", "time",
    emp(c, a.draft.employeeId), `${c.who} asked for a one-off leave ` +
    `grant for ${nm(c, a.draft.employeeId)}.`),
  "finish-grant-withdraw": (a, c) => grant(a.id, "took back", c),
  "finish-grant-restore": (a, c) => grant(a.id, "restored", c),
  "finish-incident": (a, c) => c.make("time.incident-reported", "time",
    sub("incident", `inc-new-${c.s.nextFinish}`, "Safety incident"),
    `${nm(c, a.draft.reporterId)} reported a safety incident.`),
  "finish-incident-withdraw": (a, c) => incident(a.id, "took back", c),
  "finish-incident-restore": (a, c) => incident(a.id, "restored", c),
  // Setup and access ----------------------------------------------------
  "access-keep": (a, c) => c.make("access.review-kept", "access",
    sub("review", "access", "Access review"), `${c.who} kept access for ` +
    `${a.ids.length} ${a.ids.length === 1 ? "person" : "people"} in the ` +
    "access review."),
  "access-unkeep": (a, c) => c.make("access.review-keep-undone", "access",
    sub("review", "access", "Access review"), `${c.who} took back the ` +
    `kept access of ${a.ids.length} ` +
    `${a.ids.length === 1 ? "person" : "people"} in the access review.`),
  "hook-resend": (a, c) => c.make("access.webhook-resent", "access",
    sub("webhook", a.id, "Webhook delivery"),
    `${c.who} sent a webhook delivery again.`),
  "hook-unresend": (a, c) => c.make("access.webhook-resend-undone",
    "access", sub("webhook", a.id, "Webhook delivery"),
    `${c.who} took back sending a webhook delivery again.`),
  "auditor-grant": (a, c) => c.make("access.auditor-granted", "access",
    sub("auditor", "grant", "Auditor access"), `${c.who} gave ` +
    `${a.grant.name} (${a.grant.firm}) read-only access for an audit.`),
  "auditor-ungrant": (_a, c) => c.make("access.auditor-grant-undone",
    "access", sub("auditor", "grant", "Auditor access"),
    `${c.who} took back the auditor's access.`),
  "auditor-end-date": (_a, c) => c.make("access.auditor-end-date",
    "access", sub("auditor", "grant", "Auditor access"),
    `${c.who} changed the end date of the auditor's access.`),
  "auditor-end-date-undo": (_a, c) => c.make(
    "access.auditor-end-date-undone", "access",
    sub("auditor", "grant", "Auditor access"),
    `${c.who} took back a change to the end date of the auditor's ` +
    "access."),
  "auditor-end": (_a, c) => c.make("access.auditor-ended", "access",
    sub("auditor", "grant", "Auditor access"),
    `${c.who} ended the auditor's access early.`),
  "auditor-reinstate": (_a, c) => c.make("access.auditor-reinstated",
    "access", sub("auditor", "grant", "Auditor access"),
    `${c.who} gave the auditor's access back.`),
  "connect-undo": (a, c) => c.make("setup.connection-change-undone",
    "setup", sub("connection", String(a.id), "Connection"),
    `${c.who} took back a change to a connection.`),
  "privacy-edit": (a, c) => c.make("setup.privacy-changed", "setup",
    sub("privacy", a.edit.key, a.edit.what),
    `${c.who} changed a privacy setting: ${a.edit.what}.`),
  "privacy-undo": (a, c) => c.make("setup.privacy-change-undone", "setup",
    sub("privacy", String(a.id), "Privacy setting"),
    `${c.who} took back a change to a privacy setting.`),
  "dsr-decide": (a, c) => c.make("setup.data-request-decided", "setup",
    sub("data-request", a.id, "Data request"), `${c.who} ` +
    `${a.decision.outcome === "answered" ? "answered"
      : a.decision.outcome === "declined" ? "declined"
        : "closed, for a legal duty,"} a data request.`),
  "dsr-undo": (a, c) => c.make("setup.data-request-undone", "setup",
    sub("data-request", a.id, "Data request"),
    `${c.who} took back the decision on a data request.`),
  "retention-sign": (_a, c) => c.make("setup.retention-signed-off",
    "setup", sub("retention", "run", "Retention run"),
    `${c.who} signed off the retention run.`),
  "retention-unsign": (_a, c) => c.make("setup.retention-sign-off-undone",
    "setup", sub("retention", "run", "Retention run"),
    `${c.who} took back the retention run sign-off.`),
  "rule-change-step": (a, c) => c.make("setup.rule-change-step", "setup",
    sub("rule-change", a.step.changeId, "Rule change"),
    a.step.verdict === "plan"
      ? `${a.step.who} agreed to plan a rule change for the next run.`
      : `${a.step.who} put a rule change on hold.`),
  "rule-change-undo": (a, c) => c.make("setup.rule-change-step-undone",
    "setup", sub("rule-change", a.changeId, "Rule change"),
    `${c.who} took back a step on a rule change.`),
  // Files (one action type, many operations) ----------------------------
  files: (a, c) => files(a.op, c),
} satisfies Handlers;

type Op = Extract<Action, { type: "files" }>["op"];

function files(op: Op, c: AuditCtx): AuditAddition | null {
  const { who } = c;
  const doc = (id: string): AuditAddition["subject"] =>
    sub("document", id, c.d.esign.docs().find((x) => x.id === id)?.title ??
      "Document");
  switch (op.op) {
    case "exit-plan": return c.make("people.exit-planned", "people",
      emp(c, op.employeeId), `${who} planned an exit interview for ` +
      `${nm(c, op.employeeId)}.`);
    case "exit-unplan": return c.make("people.exit-plan-undone", "people",
      sub("exit", op.id, "Exit interview"),
      `${who} took back a planned exit interview.`);
    case "exit-record": return c.make("people.exit-recorded", "people",
      sub("exit", op.id, "Exit interview"),
      `${who} recorded an exit interview.`);
    case "exit-unrecord": return c.make("people.exit-record-undone",
      "people", sub("exit", op.id, "Exit interview"),
      `${who} took back a recorded exit interview.`);
    case "sign-ask": return c.make("people.signature-asked", "people",
      doc(op.docId), `${who} asked for a signature on a document.`);
    case "sign-unask": return c.make("people.signature-ask-undone",
      "people", doc(op.docId),
      `${who} took back a request for a signature on a document.`);
    case "sign": return c.make("people.document-signed", "people",
      doc(op.docId), `${who} signed a document.`);
    case "unsign": return c.make("people.signature-undone", "people",
      doc(op.docId), `${who} took back a signature on a document.`);
    case "ask-new": return c.make("people.request-sent", "people",
      emp(c, op.draft.employeeId), `${nm(c, op.draft.employeeId)} sent a ` +
      `request ${op.draft.kind === "encash" ? "to cash out leave"
        : "to correct a time record"}.`);
    case "ask-step": {
      const ok = op.step.verdict === "signed-off";
      return c.make(ok ? "people.request-signed-off"
        : "people.request-declined", "people", sub("request", op.id,
        "Request"), `${who} ${ok ? "signed off" : "declined"} a request ` +
        `as ${op.step.stage === "hr" ? "HR" : "the General manager"}.`);
    }
    case "ask-unstep": return c.make("people.request-step-undone",
      "people", sub("request", op.id, "Request"),
      `${who} took back a step on a request.`);
    case "upload": return c.make("people.document-uploaded", "people",
      emp(c, op.file.employeeId), `${who} uploaded a document to the ` +
      `file of ${nm(c, op.file.employeeId)}.`);
    case "unupload": return c.make("people.document-upload-undone",
      "people", emp(c, op.employeeId), `${who} took back an uploaded ` +
      `document from the file of ${nm(c, op.employeeId)}.`);
    case "clock": return c.make("time.clock-recorded", "time",
      emp(c, op.draft.employeeId), `${nm(c, op.draft.employeeId)} ` +
      `clocked in or out ${op.draft.via === "kiosk" ? "at the kiosk"
        : "from a phone"}.`);
    case "unclock": return c.make("time.clock-record-undone", "time",
      sub("clock", op.id, "Clock record"),
      `${who} took back a clock record.`);
  }
}

function issue(id: string, verb: string, code: string, c: AuditCtx):
  AuditAddition {
  const i = c.d.issues().find((x) => x.id === id);
  return c.make(`pay.${code}`, "pay", i?.employeeId == null
    ? sub("pay-issue", id, "Issue") : { ...emp(c, i.employeeId),
      type: "pay-issue" }, `${c.who} ${verb} an issue` +
    `${i?.employeeId == null ? "" : ` for ${nm(c, i.employeeId)}`}.`);
}

function payRequest(id: string, verb: string, c: AuditCtx): AuditAddition {
  const r = c.s.payRequests.find((x) => x.id === id);
  return c.make("pay.request-" + (verb === "restored" ? "restored"
    : "withdrawn"), "pay", r === undefined ? sub("pay-request", id,
    "Pay request") : emp(c, r.employeeId), `${c.who} ${verb} ` +
    `${PAY_KIND[r?.kind ?? ""] ?? "a pay request"}` +
    `${r === undefined ? "" : ` for ${nm(c, r.employeeId)}`}.`);
}

function prior(id: number, code: string, verb: string, c: AuditCtx):
  AuditAddition {
  const r = c.s.priorRecords.find((x) => x.id === id);
  return c.make(`pay.prior-pay-${code}`, "pay",
    r === undefined ? sub("prior-pay", String(id), "Earlier job pay")
      : emp(c, r.employeeId), `${c.who} ${verb} the earlier job pay ` +
    `record${r === undefined ? "" : ` of ${nm(c, r.employeeId)}`}.`);
}

function hire(id: string, verb: string, c: AuditCtx): AuditAddition {
  const h = c.s.newHires.find((x) => x.id === id);
  return c.make(verb === "restored" ? "people.new-employee-restored"
    : "people.new-employee-withdrawn", "people",
  sub("new-hire", id, h?.name ?? "New employee"), `${c.who} ${verb} the ` +
    `new employee record${h === undefined ? "" : ` for ${h.name}`}.`);
}

function fix(id: string, verb: string, c: AuditCtx): AuditAddition {
  const f = c.s.timeFixes.find((x) => x.id === id);
  return c.make(verb === "restored" ? "time.correction-restored"
    : "time.correction-withdrawn", "time", f === undefined
    ? sub("time-fix", id, "Time card correction") : emp(c, f.employeeId),
  `${c.who} ${verb} a time card correction` +
    `${f === undefined ? "" : ` for ${nm(c, f.employeeId)}`}.`);
}

function cover(id: string, verb: string, c: AuditCtx): AuditAddition {
  const v = c.s.covers.find((x) => x.id === id);
  return c.make(verb === "restored" ? "time.cover-restored"
    : "time.cover-withdrawn", "time", v === undefined
    ? sub("cover", id, "Cover") : emp(c, v.approverId),
  `${c.who} ${verb} a request for cover${v === undefined ? ""
    : ` for ${nm(c, v.approverId)}`}.`);
}

function probationSubject(id: string, c: AuditCtx):
  AuditAddition["subject"] {
  const r = c.s.probationRecords[id];
  return r === undefined ? sub("probation", id, "Probation review")
    : emp(c, r.employeeId);
}

const probationName = (id: string, c: AuditCtx): string => {
  const r = c.s.probationRecords[id];
  return r === undefined ? "a person" : nm(c, r.employeeId);
};

function probation(id: string, verb: string, c: AuditCtx): AuditAddition {
  return c.make("people.probation-" + (verb === "took back"
    ? "withdrawn" : "decision-undone"), "people", probationSubject(id, c),
  `${c.who} ${verb} the probation review of ${probationName(id, c)}.`);
}

function grant(id: string, verb: string, c: AuditCtx): AuditAddition {
  const g = c.s.grants.find((x) => x.id === id);
  return c.make(verb === "restored" ? "time.leave-grant-restored"
    : "time.leave-grant-withdrawn", "time", g === undefined
    ? sub("leave-grant", id, "Leave grant") : emp(c, g.employeeId),
  `${c.who} ${verb} a one-off leave grant` +
    `${g === undefined ? "" : ` for ${nm(c, g.employeeId)}`}.`);
}

function incident(id: string, verb: string, c: AuditCtx): AuditAddition {
  return c.make(verb === "restored" ? "time.incident-restored"
    : "time.incident-withdrawn", "time", sub("incident", id,
    "Safety incident"), `${c.who} ${verb} a safety incident report.`);
}

/** The action types this file writes lines for. */
export const GAP_TYPES: readonly string[] = Object.keys(GAPS);

type Any = (a: Action, c: AuditCtx) => AuditAddition | null;

/** The line for an action `auditFor` does not name, or null. */
export function gapAudit(a: Action, c: AuditCtx): AuditAddition | null {
  const h = (GAPS as Record<string, Any>)[a.type];
  return h === undefined ? null : h(a, c);
}
