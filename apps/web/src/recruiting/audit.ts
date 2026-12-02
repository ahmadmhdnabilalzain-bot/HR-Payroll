import type { AuditAddition } from "../demo/audit-state";
import type { DemoData } from "../demo/data/types";
import type { RecAction, RecOp } from "../demo/recruiting-state";
import type { DemoState } from "../demo/state";
import { candViews, intViews, remId } from "./log";
import { reqViews } from "./reqs";
import { theEmployer } from "../tenant/say";

type Make = (action: string, area: AuditAddition["area"],
  subject: AuditAddition["subject"], summary: string) => AuditAddition;

const STAGE_WORD: Record<string, string> = { applied: "Applied",
  screening: "Screening", interview: "Interview", offer: "Offer",
  hired: "Hired", rejected: "Not taken forward", withdrawn: "Withdrew" };

/**
 * The trail line for a recruiting step: who did what on which record.
 * A candidate is named by reference and role, never by name, contact or
 * pay (the trail is read by roles that see no candidate data). An undo
 * is its own line.
 */
export function recAudit(a: RecAction, s: DemoState, d: DemoData,
  make: Make, who: string): AuditAddition | null {
  const op = a.op;
  const cands = candViews(d, s);
  const reqs = reqViews(d, s);
  const roleOf = (reqKey: string): string =>
    reqs.find((r) => r.key === reqKey)?.title ?? "a role";
  const cand = (id: string): AuditAddition["subject"] => {
    const c = cands.find((x) => x.id === id);
    return { kind: "candidate", id, type: "rec-candidate",
      label: `Candidate ${id}, ${roleOf(c?.requisitionId ?? "")}` };
  };
  const iv = (id: string): AuditAddition["subject"] => {
    const x = intViews(d, s).find((i) => i.id === id);
    return { kind: "interview", id, type: "rec-interview",
      label: `Interview ${id}, candidate ${x?.candidateId ?? ""}` };
  };
  const offer = (id: string): AuditAddition["subject"] =>
    ({ kind: "offer", id, type: "rec-offer", label: `Offer ${id}` });
  const req = (key: string): AuditAddition["subject"] =>
    ({ kind: "requisition", id: key, type: "rec-requisition",
      label: `Requisition ${key}, ${roleOf(key)}` });
  const m = (action: string, sub: AuditAddition["subject"],
    text: string): AuditAddition => make(`people.${action}`, "people", sub,
    `${who} ${text}`);
  if (op.kind === "undo") {
    const of = s.recLog.find((e) => e.seq === op.of);
    return of === undefined ? null : undoLine(of.op, m, cand, iv, offer,
      req);
  }
  return line(op, s, m, cand, iv, offer, req);
}

type M = (action: string, sub: AuditAddition["subject"], text: string)
  => AuditAddition;
type Sub = (id: string) => AuditAddition["subject"];

function undoLine(of: RecOp, m: M, cand: Sub, iv: Sub, offer: Sub,
  req: Sub): AuditAddition {
  const sub = "candId" in of ? cand(of.candId)
    : "interviewId" in of ? iv(of.interviewId)
      : "offerId" in of ? offer(of.offerId)
        : "reqKey" in of ? req(of.reqKey)
          : { kind: "recruiting", id: of.kind, label: "Recruiting" };
  return m("recruiting-undone", sub, "took back a recruiting step " +
    `(${of.kind}).`);
}

function line(op: RecOp, s: DemoState, m: M, cand: Sub, iv: Sub,
  offer: Sub, req: Sub): AuditAddition | null {
  const seq = s.nextRec;
  switch (op.kind) {
    case "post-save": return m("job-post-saved", req(op.reqKey),
      "edited the job post.");
    case "post-publish": return m(op.on ? "job-post-published"
      : "job-post-unpublished", req(op.reqKey), op.on
      ? `published the job post inside ${theEmployer()}. Nothing was ` +
        "posted outside." : "took the job post down.");
    case "setting": return m("recruiting-setting",
      { kind: "recruiting", id: op.key, label: "Recruiting setting" },
    `changed the recruiting setting ${op.key}.`);
    case "cand-add": return m("candidate-added",
      cand(`rcand-${seq}`), `added candidate rcand-${seq} to ` +
      `${req(op.reqKey).label}, source ${op.source}.`);
    case "cand-note": return m("candidate-noted", cand(op.candId),
      "added a note to a candidate.");
    case "cand-doc": return m("candidate-document", cand(op.candId),
      "added a document name to a candidate.");
    case "stage": return m("candidate-moved", cand(op.candId),
      `moved candidate ${op.candId} from ${STAGE_WORD[op.from] ??
        op.from} to ${STAGE_WORD[op.to] ?? op.to}: ${op.reason}.`);
    case "interview-book": return m("interview-booked",
      iv(`rint-${seq}`), `booked interview rint-${seq} for candidate ` +
      `${op.candId} on ${op.iso} at ${op.time}` + (op.meetingLink ===
        undefined || op.meetingLink === "" ? "." : ", with a " +
        "video-meeting link.") + (op.notify === true ? " The panel " +
        "was told in the app." : ""));
    case "interview-link": return m("interview-link",
      iv(op.interviewId), op.link === "" ? "removed the video-meeting " +
        `link of interview ${op.interviewId}.` : "set the video-meeting " +
        `link of interview ${op.interviewId}.`);
    case "cv-fields": return m("candidate-cv-read", cand(op.candId),
      `saved the CV reader's fields on candidate ${op.candId}: ` +
      `${op.years} years, ${op.skills.length} skills matched, ` +
      `education ${op.education}. Read by fixed rules.`);
    case "rank-weights": return m("ranking-weights", req(op.reqKey),
      `set the ranking weights: skills ${op.weights.skills}, years ` +
      `${op.weights.years}, education ${op.weights.education}, ` +
      `interview ${op.weights.interview}; full marks at ` +
      `${op.weights.targetYears} years.`);
    case "interview-move": return m("interview-moved",
      iv(op.interviewId), `moved interview ${op.interviewId} to ` +
      `${op.iso} at ${op.time}.`);
    case "interview-cancel": return m("interview-cancelled",
      iv(op.interviewId), `cancelled interview ${op.interviewId}.`);
    case "interview-held": return m("interview-held",
      iv(op.interviewId), `marked interview ${op.interviewId} as held; ` +
      "feedback is now due.");
    case "score": return m("scorecard-filed", iv(op.interviewId),
      `filed a scorecard on interview ${op.interviewId}.`);
    case "remind": return m("feedback-reminded", { kind: "reminder",
      id: remId(op.interviewId, op.toId), type: "rec-reminder",
      label: `Feedback due on ${op.interviewId}` }, op.auto
      ? "was sent an automatic feedback reminder." : "sent a feedback " +
        `reminder on interview ${op.interviewId}.`);
    case "decide": return m(`candidate-${op.verdict}`, cand(op.candId),
      op.verdict === "decline" ? `recorded a decision on candidate ` +
        `${op.candId}: declined. A reason was given. A message was ` +
        "prepared, not sent."
        : `recorded a decision on candidate ${op.candId}: ${op.verdict}, ` +
        `${op.reason}. A message was prepared, not sent.`);
    case "message": return m("candidate-message", cand(op.candId),
      `prepared a ${op.message} message for candidate ${op.candId}. It ` +
      "was not sent.");
    case "offer-new": return m("offer-prepared", offer(`roffer-${seq}`),
      `prepared offer roffer-${seq} for candidate ${op.candId}.`);
    case "offer-sign": return m(op.verdict === "signed"
      ? "offer-signed-off" : op.verdict === "returned" ? "offer-returned"
        : "offer-declined", offer(op.offerId), `${op.verdict === "signed"
      ? "signed off" : op.verdict} step ${op.order} of offer ` +
      `${op.offerId}.`);
    case "offer-send": return m("offer-given", offer(op.offerId),
      `recorded offer ${op.offerId} as given to the candidate. The app ` +
      "sent nothing.");
    case "offer-answer": return m("offer-answered", offer(op.offerId),
      `recorded the answer to offer ${op.offerId}: ${op.answer}.`);
    case "handoff": return m("handoff-started", offer(op.offerId),
      `started the joiner checklist and employee record draft from ` +
      `offer ${op.offerId}.`);
    case "handoff-check": return m("handoff-checked", offer(op.offerId),
      `${op.done ? "ticked" : "unticked"} ${op.item} on the joiner list ` +
      `of offer ${op.offerId}.`);
    case "pool": return m(op.on ? "pool-added" : "pool-removed",
      cand(op.candId), op.on ? "added a candidate to the talent pool " +
        "with consent." : "removed a candidate from the talent pool.");
    case "erase": return m("candidate-erased", cand(op.candId),
      `removed the data of candidate ${op.candId}: ${op.reason}.`);
    case "undo": return null;
  }
}
