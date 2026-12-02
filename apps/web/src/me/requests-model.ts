import { askRows, isLetter, STATE_TONE } from "../asks/model";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { letterIsOpen, letterRows } from "../people/papers/model";
import { LETTER_KIND, LETTER_STATUS, type Tone }
  from "../people/papers/words";
import {
  accessRows,
  changeRows,
  ticketRows,
  travelRows,
} from "../people/requests/model";
import {
  ACCESS_STATUS,
  CHANGE_STATUS,
  TICKET_STATUS,
  TRAVEL_STATUS,
} from "../people/requests/words";
import { docHref } from "../docs/href";

/**
 * Everything one person asked for besides leave, as one list: letters,
 * air tickets, questions to HR, changes of details, access requests,
 * expense claims and IT requests. "My requests and letters", "My
 * requests" and the employee's Home read this one function, so a
 * request sent anywhere shows in all of them with the same status.
 */
export interface MyRequestItem {
  id: string;
  kind: string;
  title: string;
  /** ISO date sent. */
  on: string;
  word: string;
  tone: Tone;
  /** Still waiting on someone (counts as open). */
  open: boolean;
  /** A letter issued on this day (ISO), or null while not issued. */
  issuedOn?: string | null;
  href?: string;
}

const ASK_TONE: Record<string, Tone> = { warn: "warn", ok: "ok",
  stop: "quiet", neutral: "quiet" };

export function myRequestItems(d: DemoData, s: DemoState, me: string)
  : MyRequestItem[] {
  const letters = letterRows(d, s).filter((l) => l.employeeId === me)
    .map((l): MyRequestItem => ({ id: l.id, kind: "Letter",
      on: l.requestedOn, title: LETTER_KIND[l.kind],
      word: LETTER_STATUS[l.status][0], tone: LETTER_STATUS[l.status][1],
      open: letterIsOpen(l), issuedOn: l.issuedOn,
      // A catalogue letter opens its request record; a seeded paper
      // letter opens its document, which the same guard as every
      // document checks for the person it is about (docs/access.ts).
      href: l.askId === null ? docHref("letter", l.id)
        : hrefOf("me", "ask", l.askId) }));
  const others = askRows(s).filter((a) => a.employeeId === me &&
    !isLetter(a.type)).map((a): MyRequestItem => ({ id: a.id,
    kind: a.type === "expense" ? "Expense claim" : a.type === "access"
      ? "Access or role change" : "IT request", on: a.sentOn, title: a.name,
    word: a.statusText, tone: ASK_TONE[STATE_TONE[a.progress.state]] ??
      "quiet", open: a.progress.state === "waiting" ||
      a.progress.state === "returned",
    href: hrefOf("me", "ask", a.id) }));
  const travel = travelRows(d, s).filter((r) => r.employeeId === me)
    .map((r): MyRequestItem => ({ id: r.id, kind: "Air ticket",
      on: r.raisedOn, title: r.title, word: TRAVEL_STATUS[r.status][0],
      tone: TRAVEL_STATUS[r.status][1], open: r.status === "open",
      href: hrefOf("me", "hr-requests") }));
  const tickets = ticketRows(d, s).filter((t) => t.employeeId === me)
    .map((t): MyRequestItem => ({ id: t.id, kind: "Question to HR",
      on: t.raisedOn, title: t.subject, word: TICKET_STATUS[t.status][0],
      tone: TICKET_STATUS[t.status][1], open: t.status !== "solved",
      href: hrefOf("me", "hr-requests", t.id) }));
  const changes = changeRows(d, s).filter((r) => r.employeeId === me)
    .map((r): MyRequestItem => ({ id: r.id, kind: "Change of details",
      on: r.raisedOn, title: r.field, word: CHANGE_STATUS[r.status][0],
      tone: CHANGE_STATUS[r.status][1],
      open: r.status === "open" || r.status === "proof",
      href: hrefOf("me", "change-details") }));
  const access = accessRows(d, s).filter((r) => r.employeeId === me)
    .map((r): MyRequestItem => ({ id: r.id, kind: "Access or role change",
      on: r.raisedOn, title: r.roleLabel, word: ACCESS_STATUS[r.status][0],
      tone: ACCESS_STATUS[r.status][1], open: r.status === "open",
      href: hrefOf("me", "access-request") }));
  // A request made through the catalogue (type "access") is also in the
  // access rows only when made on the requests screens; the catalogue's
  // own copy is the ask above, so drop an ask that names the same id.
  const seen = new Set(access.map((x) => x.id));
  return [...letters, ...others.filter((x) => !seen.has(x.id)), ...travel,
    ...tickets, ...changes, ...access]
    .sort((a, c) => c.on.localeCompare(a.on));
}

/** What still waits on someone, newest first. */
export const myOpenRequests = (d: DemoData, s: DemoState, me: string)
  : MyRequestItem[] => myRequestItems(d, s, me).filter((x) => x.open);
