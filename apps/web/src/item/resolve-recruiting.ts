import { hrefOf } from "../demo/route";
import { candViews, intViews, isClosed, nameOf, reminders }
  from "../recruiting/log";
import { offerOf } from "../recruiting/offers";
import { reqByKey } from "../recruiting/reqs";
import type { ItemModel, Resolver } from "./types";
import { theEmployer } from "../tenant/say";

/**
 * The recruiting records on the shared item page: a requisition, a
 * candidate, an interview, an offer and a feedback reminder. The model
 * is built before the access check and knows no role, so it holds no
 * pay, no nationality and no contact detail: the panel (recruiting/
 * panels) applies the role rules to those. Offers are pay items and
 * name nobody but HR and the General manager as involved.
 */

const here = (...rest: string[]): string =>
  hrefOf("people", "recruiting", ...rest);

const OWNER = { ownerKey: "hiring", ownerId: null } as const;

/** An open position: the job post, the pipeline, the target. */
export const recRequisition: Resolver = (c, id) => {
  const r = reqByKey(c.d, c.s, id);
  if (r === null) return null;
  const open = r.status === "open";
  return { type: "rec-requisition", id, label: "Requisition",
    title: `${r.title}, ${r.departmentText}`,
    what: `${r.headcount} position${r.headcount === 1 ? "" : "s"}, grade ` +
      `${r.grade}, start ${c.d.hiring.dateText(r.startIso)}. ` +
      r.justification,
    why: "The seat stays empty until a person is found and joins; the " +
      "team carries the work meanwhile.",
    since: r.signedOffIso === null ? null : { iso: r.signedOffIso,
      word: "Signed off on" }, state: open ? "open" : "done",
    stateWord: r.status === "open" ? "Open" : r.status === "on-hold"
      ? "On hold" : "Filled", personId: null,
    involves: [r.hiringManagerId, r.request.raisedById], ...OWNER,
    how: ["Check the job post built from the role profile.",
      `Publish it inside ${theEmployer()}.`,
      "Move candidates along the board."],
    fix: { kind: "rec", item: "rec-requisition", id },
    record: { href: hrefOf("people", "hiring", "requests", r.request.id),
      label: "Open the hiring request" }, pay: false,
    facts: r.signedOffIso === null ? []
      : [{ label: "Signed off", value: `Request ${r.request.number}`,
        iso: r.signedOffIso }] };
};

const involvedIn = (c: Parameters<Resolver>[0], candId: string,
  reqKey: string): string[] => {
  const r = reqByKey(c.d, c.s, reqKey);
  const panel = intViews(c.d, c.s).filter((i) => i.candidateId ===
    candId).flatMap((i) => i.panelIds);
  return [...new Set([...(r === null ? [] : [r.hiringManagerId,
    r.request.raisedById]), ...panel])];
};

/** A candidate: the name and the stage, nothing sensitive. */
export const recCandidate: Resolver = (c, id) => {
  const x = candViews(c.d, c.s).find((k) => k.id === id);
  if (x === undefined) return null;
  const r = reqByKey(c.d, c.s, x.requisitionId);
  const role = r?.title ?? "a role";
  const word = c.d.recruiting.stageRules.find((k) => k.stage ===
    x.stageNow)?.label ?? (x.stageNow === "rejected"
    ? "Not taken forward" : "Withdrew");
  return { type: "rec-candidate", id, label: "Candidate",
    title: `${x.name}, ${role}`, what: `${word} for ${role}. Applied on ` +
      `${c.d.hiring.dateText(x.appliedIso)}, source ${x.source}.`,
    why: "A person is waiting for an answer, and the seat stays empty " +
      "while the candidate waits.",
    since: { iso: x.appliedIso, word: "Applied on" },
    state: isClosed(x) ? "done" : "open", stateWord: word, personId: null,
    involves: involvedIn(c, id, x.requisitionId), ...OWNER,
    how: ["Read the profile and the scorecards.",
      "Move the candidate or record a decision, with a reason.",
      "The message to the candidate is prepared for you to copy."],
    fix: { kind: "rec", item: "rec-candidate", id },
    record: { href: here("board"), label: "Open the pipeline board" },
    pay: false, facts: [{ label: "Applied", value: `Source ${x.source}`,
      iso: x.appliedIso }, { label: `In ${word}`, value: "Stage entered",
      iso: x.sinceIso }] };
};

/** An interview: when, who is on the panel, the scorecards. */
export const recInterview: Resolver = (c, id) => {
  const iv = intViews(c.d, c.s).find((i) => i.id === id);
  if (iv === undefined) return null;
  const cand = candViews(c.d, c.s).find((k) => k.id === iv.candidateId);
  const r = cand === undefined ? null : reqByKey(c.d, c.s,
    cand.requisitionId);
  const word = { booked: "Booked", held: "Waiting for feedback",
    done: "Done", cancelled: "Cancelled" }[iv.status];
  return { type: "rec-interview", id, label: "Interview",
    title: `${iv.stageName}: ${cand?.name ?? ""}`,
    what: `${c.d.hiring.dateText(iv.iso)} at ${iv.time} with ` +
      iv.panelIds.map((p) => nameOf(c.d, p)).join(", ") + ".",
    why: "The decision waits on the panel's scorecards.",
    since: { iso: iv.iso, word: "On" },
    state: iv.status === "done" || iv.status === "cancelled" ? "done"
      : "open", stateWord: word, personId: null,
    involves: [...iv.panelIds, ...(r === null ? [] : [r.hiringManagerId])],
    ...OWNER, how: ["Hold the interview.", "Each interviewer fills a " +
      "scorecard against the role's competencies.",
    "HR collects them and reminds anyone who is late."],
    fix: { kind: "rec", item: "rec-interview", id },
    record: cand === undefined ? null : { href: hrefOf("item",
      "rec-candidate", cand.id), label: "Open the candidate" },
    pay: false, facts: [{ label: "Interview", value: iv.stageName,
      iso: iv.iso }] };
};

/** An offer: a pay item, HR and the General manager only. */
export const recOffer: Resolver = (c, id) => {
  const o = offerOf(c.d, c.s, id);
  if (o === null) return null;
  const word = o.state === "signing" ? "Waiting for sign-off"
    : o.state === "ready" ? "Ready to give" : o.state === "sent"
      ? "Given, waiting for the answer" : o.state === "accepted"
        ? "Accepted" : o.state === "declined" ? "Declined" : "Not signed off";
  return { type: "rec-offer", id, label: "Offer",
    title: `${o.title}: ${o.candidateName}`,
    what: `Offer ${o.number} for ${o.title}, grade ${o.grade}, start ` +
      `${c.d.hiring.dateText(o.startIso)}.`,
    why: "The seat stays empty until the offer is signed off, given and " +
      "answered.", since: { iso: o.preparedOn, word: "Prepared on" },
    state: o.state === "signing" || o.state === "ready" || o.state ===
      "sent" ? "open" : "done", stateWord: word, personId: null,
    involves: [], ...OWNER, how: ["Check the pay against the grade band.",
      "The people on the chain sign off, one after the other.",
      "Give the letter and record the answer."],
    fix: { kind: "rec", item: "rec-offer", id },
    record: o.seeded ? { href: hrefOf("people", "moves", "offers", id),
      label: "Open the offer letter page" } : { href: here("offers"),
      label: "All offers" }, pay: true,
    facts: [{ label: "Prepared", value: o.number,
      iso: o.preparedOn }] };
};

/** A feedback reminder: one interviewer's scorecard that is due. */
export const recReminder: Resolver = (c, id) => {
  const r = reminders(c.d, c.s).find((x) => x.id === id);
  if (r === undefined) return null;
  const iv = intViews(c.d, c.s).find((i) => i.id === r.interviewId);
  return { type: "rec-reminder", id, label: "Feedback reminder",
    title: `Scorecard due from ${nameOf(c.d, r.interviewerId)}`,
    what: `${iv?.stageName ?? "An interview"} for candidate ` +
      `${iv?.candidateId ?? ""}. Due ${c.d.hiring.dateText(r.dueIso)}.`,
    why: "The panel's decision waits on this scorecard.",
    since: { iso: r.dueIso, word: "Due on" },
    state: "open", stateWord: r.overdue ? "Late" : "Due",
    personId: null, involves: [r.interviewerId], ...OWNER,
    how: ["The interviewer fills in the scorecard.",
      "HR sends a reminder if it is late."],
    fix: { kind: "rec", item: "rec-reminder", id },
    record: iv === undefined ? null : { href: hrefOf("item",
      "rec-interview", iv.id), label: "Open the interview" },
    pay: false, facts: [{ label: "Due", value: "Feedback", iso: r.dueIso }] };
};
