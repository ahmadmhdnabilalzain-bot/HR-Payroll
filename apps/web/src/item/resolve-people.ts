import { askById, askHref, askRows } from "../asks/model";
import { hrefOf } from "../demo/route";
import { requestHref, requestsNow } from "../people/hiring/model";
import { expiryFeed, governmentLetters, sourceHref, waitingOnHr }
  from "../people/expiry/model";
import { letterRows } from "../people/papers/model";
import { LETTER_KIND } from "../people/papers/words";
import { expiryKey } from "./owners";
import type { ItemModel, Resolver } from "./types";
import { nameOf } from "./util";
import { theEmployer } from "../tenant/say";

/**
 * People-side items: a paper that ends, a government letter, a staff
 * request, a letter, a hiring request. Each says what it is, why it
 * matters and where the record lives; the fix reuses the list's own
 * action where one exists.
 */

const REQUEST_STATUS_TEXT: Record<string, string> = { "with-hr": "With HR",
  changes: "Changes asked for", "with-gm": "With the General manager",
  open: "Signed off", "on-hold": "On hold", declined: "Declined",
  withdrawn: "Withdrawn", filled: "Filled" };

const PAPER_WHY: Record<string, string> = {
  "residence-visa": "A lapsed residence visa holds up the person's " +
    "pay and travel, and renewals take days, not hours.",
  "labour-card": "A lapsed labour card holds up the person's file " +
    "and the renewal queue grows near the end date.",
  "emirates-id": "A lapsed Emirates ID slows down bank and medical " +
    "steps for the person.",
  passport: "A passport that is about to run out has to be renewed at " +
    "the person's own embassy, which takes the longest.",
  "medical-insurance": "Cover that has ended leaves the person without " +
    "medical insurance until it is renewed.",
  "vehicle-registration": "A car with an ended registration cannot be " +
    "driven on the road, and the person holding it cannot use it.",
  "regulated-role": "The register holds the fact that the company " +
    "keeps a record for this role and when it ends. Whether it is " +
    "renewed is the company's own decision.",
  "vehicle-insurance": "A car has to be insured with a licensed insurer " +
    "to be licensed or renewed; without it the car stays off the road.",
};

const PAPER_HOW = ["Start the renewal: a task goes to HR and the person " +
  "sees it on their papers.", "The person uploads the new copy.",
"HR checks it and files it. The date then drops off this list."];

/** A role record has no renewal task: the register's page is where the
 * company enters the new reference and dates, and where it is signed
 * off as complete as entered. */
const ROLE_HOW = ["Open the role in the register.",
  "HR enters the new reference and dates.",
  "The General manager signs the record off as complete as entered."];

/** A paper with an end date (visa, card, ID, passport, insurance). */
export const expiry: Resolver = (c, id) => {
  const { d, s } = c;
  const r = expiryFeed(d, s).find((x) => x.id === id);
  if (r === undefined) return null;
  const gone = r.daysLeft < 0;
  const state = r.upload !== null ? "Renewal uploaded"
    : r.renewal !== null || r.renewalCase !== null ? "Renewal started"
      : gone ? "Expired" : "Open";
  const open = r.upload === null;
  const role = r.kind === "regulated-role";
  return { type: "expiry", id, label: r.display.kind,
    title: `${r.display.kind}: ${r.holderName}`,
    what: `${r.display.kind} ${r.display.when.toLowerCase()} ` +
      `(${r.display.expires}).`,
    why: PAPER_WHY[r.kind] ?? "A paper that has ended has to be " +
      "renewed before it is needed again.",
    since: { iso: r.expiresOn, word: gone ? "Ended on" : "Ends on" },
    state: open ? "open" : "done", stateWord: state,
    personId: r.employeeId, involves: r.employeeId === null ? []
      : [r.employeeId], ownerKey: expiryKey(r.kind), ownerId: null,
    how: role ? ROLE_HOW : PAPER_HOW,
    fix: role ? { kind: "regrole", id: id.replace(/^reg-/, "") }
      : { kind: "renew", row: r },
    record: role ? { href: hrefOf("regulated-roles", "register"),
      label: "Open the register" }
      : { href: hrefOf("people", "papers", "expiring", id),
        label: "Open Documents expiring" }, pay: false,
    facts: [{ label: gone ? "Ended" : "Ends", value: r.display.kind,
      iso: r.expiresOn }, ...(r.renewal === null ? [] : [{
      label: "Renewal started", value: `By ${nameOf(d, r.renewal.by)}`,
      iso: r.renewal.on }])] };
};

/** A letter from a government office with a reply date. */
export const govLetter: Resolver = (c, id) => {
  const { d, s } = c;
  const l = governmentLetters(d, s).find((x) => x.id === id);
  if (l === undefined) return null;
  const open = l.status === "new" || l.status === "in-progress";
  return { type: "gov-letter", id, label: "Government letter",
    title: `${l.authority}: ${l.subject}`, what: l.summary,
    why: l.overdue ? "The reply date has passed. Every day without a " +
      "reply makes the answer harder to give."
      : `A reply is due on ${l.dueOn}. It covers ${l.asks.length} ` +
        "points, in the order below.",
    since: { iso: l.receivedOn, word: "Received on" },
    state: open ? "open" : "done", stateWord: d.expiry.govStatusWord[
      l.status], personId: l.employeeId,
    involves: l.employeeId === null ? [] : [l.employeeId],
    ownerKey: null, ownerId: l.ownerId,
    how: [...l.asks.map((a, n) => `${n + 1}. ${a}`),
      "Move the letter along as you work: in progress, replied, closed."],
    fix: { kind: "gov", letter: l }, record: { href: hrefOf("people",
      "papers", "gov-letters", id), label: "Open the letter" },
    pay: false, facts: [{ label: "Received", value: l.reference,
      iso: l.receivedOn }, { label: "Reply due", value: l.authority,
      iso: l.dueOn }] };
};

/** A request waiting on HR: staff request, change, help desk, letter. */
export const request: Resolver = (c, id) => {
  const { d, s } = c;
  const row = waitingOnHr(d, s).find((x) => x.id === id ||
    x.sourceId === id);
  if (row !== undefined) {
    const late = row.sla === "overdue";
    return { type: "request", id, label: row.display.type,
      title: `${row.title}: ${nameOf(d, row.employeeId)}`,
      what: `${row.display.type} from ${nameOf(d, row.employeeId)}.`,
      why: late ? "It is past its service time, so the person is " +
        "still waiting."
        : "The person is waiting for HR; it should be answered by " +
          row.dueOn + ".",
      since: { iso: row.raisedOn, word: "Raised on" }, state: "open",
      stateWord: row.display.sla, personId: row.employeeId,
      involves: [row.employeeId], ownerKey: null, ownerId: null,
      how: ["Open it and read what is asked.", "Answer or do it there.",
        "It leaves the Waiting list when it is closed."],
      fix: { kind: "steps" }, record: { href: sourceHref(row),
        label: "Open the request" }, pay: false,
      facts: [{ label: "Raised", value: row.display.type,
        iso: row.raisedOn }, { label: "Due", value: row.display.sla,
        iso: row.dueOn }] };
  }
  const a = askById(s, id);
  if (a === null) return null;
  const t = askRows(s).find((x) => x.id === id);
  const waiting = a.progress.state === "waiting";
  return { type: "request", id, label: a.name,
    title: `${a.name}: ${nameOf(d, a.employeeId)}`,
    what: t?.statusText ?? "", why: waiting
      ? `It goes through ${a.chain.length} step` +
        `${a.chain.length === 1 ? "" : "s"}; nothing is issued before ` +
        "the last one signs." : "It has been decided.",
    since: { iso: a.sentOn, word: "Sent on" },
    state: waiting ? "open" : "done", stateWord: t?.statusText ?? "",
    personId: a.employeeId, involves: [a.employeeId, a.by,
      ...a.chain.map((x) => x.personId)], ownerKey: a.type,
    ownerId: a.progress.current?.personId ?? null,
    how: ["The people in the chain sign in order.",
      "A step can return it with a note.", "The last signature issues it."],
    fix: { kind: "steps" }, record: { href: askHref(d, s, a),
      label: "Open the request" }, pay: a.showsPay,
    facts: [{ label: "Sent", value: `By ${nameOf(d, a.by)}`,
      iso: a.sentOn }] };
};

/** A letter an employee asked for. */
export const letter: Resolver = (c, id) => {
  const { d, s } = c;
  const l = letterRows(d, s).find((x) => x.id === id);
  if (l === undefined) return null;
  const open = l.status === "pending" || l.status === "draft" ||
    l.status === "returned";
  return { type: "letter", id, label: LETTER_KIND[l.kind],
    title: `${LETTER_KIND[l.kind]}: ${nameOf(d, l.employeeId)}`,
    what: `${LETTER_KIND[l.kind]} for ${l.purpose}, addressed to ` +
      `${l.addressee}.`,
    why: `The person needs it for something outside ${theEmployer()}, ` +
      "and it is not valid until it is signed.",
    since: { iso: l.requestedOn, word: "Asked on" },
    state: open ? "open" : "done", stateWord: l.status === "issued"
      ? "Issued" : l.status === "pending" ? "Waiting to be signed"
        : l.status[0]!.toUpperCase() + l.status.slice(1),
    personId: l.employeeId, involves: [l.employeeId, l.signerId],
    ownerKey: l.askId === null ? null : (askById(s, l.askId)?.type ??
      null), ownerId: l.signerId,
    how: ["Check the details and the purpose.",
      "Sign it off in the letters list, or return it with a note.",
      "The person sees it ready on their documents."],
    fix: { kind: "steps" }, record: { href: hrefOf("people", "papers",
      "letters", id), label: "Open the letter" },
    pay: l.kind === "salary-certificate" || l.kind === "bank-letter",
    facts: [{ label: "Asked", value: l.reference,
      iso: l.requestedOn }] };
};

/** A request to hire. */
export const hiringRequest: Resolver = (c, id) => {
  const { d, s } = c;
  const r = requestsNow(d, s).find((x) => x.id === id);
  if (r === undefined) return null;
  const open = r.status === "with-hr" || r.status === "changes" ||
    r.status === "with-gm";
  return { type: "hiring-request", id, label: "Hiring request",
    title: `${r.title}, ${r.departmentText}`,
    what: `${r.number}: ${r.headcount} ${r.reason === "new" ? "new " : ""}` +
      `position${r.headcount === 1 ? "" : "s"}, start ${r.start.display}.`,
    why: "The seat stays empty until the request is signed off and a " +
      "person is found; the work is carried by the team meanwhile.",
    since: { iso: r.raisedOn.iso, word: "Raised on" },
    state: open ? "open" : "done", stateWord: REQUEST_STATUS_TEXT[
      r.status] ?? r.status, personId: r.raisedById,
    involves: [r.raisedById, r.hiringManagerId], ownerKey: "hiring",
    ownerId: null,
    how: ["HR checks the budget and the job description.",
      "The General manager signs it off.",
      "The position opens on the board."],
    fix: { kind: "steps" }, record: { href: requestHref(id),
      label: "Open the request" }, pay: false,
    facts: [{ label: "Raised", value: `By ${r.raisedByName}`,
      iso: r.raisedOn.iso }] };
};
