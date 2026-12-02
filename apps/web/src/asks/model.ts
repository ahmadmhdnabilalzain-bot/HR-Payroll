import type { HomeNotification, HomeTask } from "../demo/data/home-types";
import type {
  AskField,
  Chain,
  ChainStep,
  RequestTemplate,
  RequestTypeId,
  SignStepRule,
} from "../demo/data/signing-types";
import type { DemoData } from "../demo/data/types";
import type { Ask, AskMark, AsksSlice } from "../demo/asks-state";
import { hrefOf } from "../demo/route";
import type { DemoState, Role } from "../demo/state";
import { personFor } from "../demo/time-off";
import { wfWaiting } from "../workflow/asks-hook";
import {
  askLetterState,
  LETTER_WORD,
} from "../people/papers/letter-status";

/**
 * The request catalogue's rules, pure: the templates and the who-signs
 * table as the store has changed them, a request's progress along its
 * frozen chain, who may see pay on a letter, and the To do rows and
 * notifications each step makes. Screens and the inbox read these, so
 * a sign-off made anywhere shows everywhere.
 */

type S = Pick<DemoState, "role" | "hideAmounts"> & AsksSlice;

/** The steps for a request type: the latest Setup edit, else the table. */
export function stepsFor(d: DemoData, s: Pick<AsksSlice, "signingEdits">,
  type: RequestTypeId): readonly SignStepRule[] {
  const edit = [...s.signingEdits].reverse().find((e) => e.type === type);
  if (edit !== undefined) return edit.steps;
  return d.signing.table.find((r) => r.type === type)?.steps ?? [];
}

/** Templates: seeded ones with their latest edit, then new ones. */
export function templatesOf(d: DemoData,
  s: Pick<AsksSlice, "templateEdits">): RequestTemplate[] {
  const latest = new Map<string, RequestTemplate>();
  for (const e of s.templateEdits) latest.set(e.template.id, e.template);
  const seeded = d.signing.templates.map((t) => latest.get(t.id) ?? t);
  const known = new Set(seeded.map((t) => t.id));
  return [...seeded, ...[...latest.values()].filter((t) =>
    !known.has(t.id))];
}

export const templateById = (d: DemoData, s: S, id: string)
  : RequestTemplate | null =>
  templatesOf(d, s).find((t) => t.id === id) ?? null;

/** Does any template on this chain show pay (published or not)? */
export const typeShowsPay = (d: DemoData,
  s: Pick<AsksSlice, "templateEdits">, type: RequestTypeId): boolean =>
  templatesOf(d, s).some((t) => t.signing === type && t.showsPay);

/** Letters have a body and a print; access and claims do not. */
export const isLetter = (type: RequestTypeId): boolean =>
  type !== "access" && type !== "expense" && !type.startsWith("it-");

/**
 * What the claim form says before sending: the unconditional steps in
 * order, then the steps above the limit in brackets. Reads the chain,
 * so a Setup edit changes it.
 */
export function claimRouteText(ch: Chain): string {
  const plain = ch.steps.filter((c) => c.condition === null);
  const above = ch.steps.filter((c) => c.condition !== null);
  const head = `Goes to ${plain.map((c) => c.name).join(", then ")}`;
  return above.length === 0 ? head : `${head} (and ${above.map((c) =>
    `${c.name} ${c.condition!.replace(/^only /, "")}`).join(", then ")})`;
}

/** Letter kinds that get a verification code once ready. */
export const HAS_CODE: readonly RequestTypeId[] = ["salary-certificate",
  "noc"];

/** The chain a request would follow now, for this person. */
export function chainFor(d: DemoData, s: S, type: RequestTypeId,
  employeeId: string): Chain {
  return d.signing.chain(type, employeeId, stepsFor(d, s, type));
}

/** May this person ask for this template (published, audience)? */
export function mayRequest(d: DemoData, t: RequestTemplate,
  employeeId: string): boolean {
  if (!t.published) return false;
  if (t.audience === "everyone") return true;
  const p = d.people.person(employeeId);
  return p !== null && p.status !== "probation";
}

export type AskState = "waiting" | "returned" | "declined" | "ready" |
  "withdrawn";

export interface AskProgress {
  state: AskState;
  /** The step waiting now (state "waiting"), else null. */
  current: ChainStep | null;
  /** Everyone who may act now: the current step, or on a custom route
   * every step of the waiting group and any escalation that is due. */
  waitingOn: ChainStep[];
  /** This round's sign-offs, by step order. */
  signed: AskMark[];
  /** The last decision of any kind (for history and the comment). */
  last: AskMark | null;
  /** HR's issue of a signed letter to the employee, or null. */
  issuedOn: string | null;
  /** Every mark, oldest first. */
  marks: AskMark[];
  readyOn: string | null;
}

/** Where a request stands: a return or a resend starts a new round. */
export function progressOf(a: Ask, all: readonly AskMark[]): AskProgress {
  const marks = all.filter((m) => m.askId === a.id);
  const last = marks.at(-1) ?? null;
  const from = marks.map((m) => m.verdict).lastIndexOf("resent");
  const round = marks.slice(from + 1);
  const signed = round.filter((m) => m.verdict === "signed");
  const issue = round.find((m) => m.verdict === "issued");
  // An issue follows the last signature; it is not a stop.
  const stop = round.find((m) => m.verdict !== "signed" &&
    m.verdict !== "issued");
  const base = { signed, last, marks, waitingOn: [] as ChainStep[],
    issuedOn: null };
  if (stop?.verdict === "withdrawn") {
    return { ...base, state: "withdrawn", current: null, readyOn: null };
  }
  if (stop?.verdict === "declined") {
    return { ...base, state: "declined", current: null, readyOn: null };
  }
  if (stop?.verdict === "returned") {
    return { ...base, state: "returned", current: null, readyOn: null };
  }
  const waitingOn = a.wf !== undefined ? wfWaiting(a, signed, marks)
    : a.chain.filter((c) => !signed.some((m) => m.order === c.order))
      .slice(0, 1);
  const next = waitingOn[0];
  // An issue counts only once every signature is in (the chain is ready).
  return next === undefined
    ? { ...base, state: "ready", current: null,
      readyOn: signed.at(-1)?.on ?? a.sentOn, issuedOn: issue?.on ?? null }
    : { ...base, state: "waiting", current: next, waitingOn,
      readyOn: null, issuedOn: null };
}

export interface AskRow extends Ask {
  progress: AskProgress;
  /** "Step 1 of 2" while waiting. */
  stepText: string;
  /** "Waiting for Fatima Al Ketbi", "Ready: download", ... */
  statusText: string;
}

export const STATE_TONE: Record<AskState, "warn" | "ok" | "stop" |
  "neutral"> = { waiting: "warn", returned: "warn", declined: "stop",
  ready: "ok", withdrawn: "neutral" };

export function askRows(s: Pick<AsksSlice, "catAsks" | "askMarks">)
  : AskRow[] {
  return s.catAsks.map((a) => {
    const p = progressOf(a, s.askMarks);
    const n = a.chain.length;
    const stepText = p.current === null ? ""
      : `Step ${p.current.order} of ${n}`;
    const statusText = p.state === "waiting"
      ? `Waiting for ${[...new Set(p.waitingOn.map((c) => c.name))]
        .join(" and ")}`
      : p.state === "ready" ? (!isLetter(a.type) ? "Done: signed off"
        : LETTER_WORD[askLetterState({ state: p.state,
          issuedOn: p.issuedOn })])
        : p.state === "returned" ? `Returned by ${p.last?.name ?? "HR"}`
          : p.state === "declined" ? `Declined by ${p.last?.name ?? "HR"}`
            : "Withdrawn";
    return { ...a, progress: p, stepText, statusText };
  });
}

export const askById = (s: Pick<AsksSlice, "catAsks" | "askMarks">,
  id: string): AskRow | null =>
  askRows(s).find((a) => a.id === id) ?? null;

/** Does the viewer take part (requester, a signer, or HR or the GM)? */
export function mayView(d: DemoData, s: Pick<DemoState, "role">,
  a: Ask): boolean {
  const me = personFor(d, s.role);
  return a.employeeId === me || a.by === me || s.role === "hr" ||
    s.role === "gm" || a.chain.some((c) => c.personId === me ||
      c.delegateId === me);
}

/**
 * Pay on a letter: the person it is about, and HR and the GM. Never IT
 * or a line manager (owner's verdict), whatever the table says. Hide
 * amounts masks it for everyone (Money does that).
 */
export function maySeePay(d: DemoData, role: Role, employeeId: string)
  : boolean {
  if (role === "hr" || role === "gm") return true;
  // IT sees no pay at all, its own included (owner's verdict).
  return role !== "it" && personFor(d, role) === employeeId;
}

/** The request's own page (seam for the shared item link). */
export function askHref(d: DemoData, s: Pick<DemoState, "role">,
  a: Ask): string {
  // IT requests have their own page (src/it), for IT, HR and the GM.
  if (a.type.startsWith("it-") && (s.role === "it" || s.role === "hr" ||
    s.role === "gm")) return hrefOf("it", "requests", a.id);
  return isLetter(a.type) && (s.role === "hr" || s.role === "gm")
    ? hrefOf("people", "papers", "letters", a.id)
    : hrefOf("me", "ask", a.id);
}

const task = (me: string, id: string, title: string, detail: string,
  href: string): HomeTask & { href: string } => ({ id, assigneeId: me,
  title, detail, dueOn: null, dueText: "", urgency: "soon",
  priority: "normal", status: "open", completedOn: null,
  source: { kind: "checklist", id }, subjectEmployeeId: null,
  target: href, href });

/**
 * To do rows: the signer whose step is waiting, and the requester when
 * a request comes back. Only requests sent in the demo make rows, so
 * the seeded Home counts stay as they are. Each closes when the request
 * moves on.
 */
export function askTasks(d: DemoData, s: S)
  : (HomeTask & { href: string })[] {
  const me = personFor(d, s.role);
  const nameOf = (id: string): string => d.people.person(id)?.name.en
    ?? id;
  const out: (HomeTask & { href: string })[] = [];
  for (const a of askRows(s)) {
    const href = askHref(d, s, a);
    const p = a.progress;
    const mine = p.waitingOn.find((c) => c.personId === me);
    if (p.state === "waiting" && mine !== undefined) {
      const fulfil = a.type.startsWith("it-") &&
        mine.role.startsWith("it");
      out.push(task(me, `ask:${a.id}:${mine.order}:${
        p.marks.length}`, `${fulfil ? "Fulfil" : "Sign off"}: ${a.name} ` +
        `for ${nameOf(a.employeeId)}`,
      `${a.stepText} · sent ${a.sentOn.slice(8)} ${monthOf(a.sentOn)}`,
      href));
    }
    if (p.state === "returned" && a.employeeId === me) {
      out.push(task(me, `ask:${a.id}:returned:${p.marks.length}`,
        `Look at the comment on your ${a.name.toLowerCase()}`,
        p.last?.comment ?? "", href));
    }
  }
  return out;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec"];
const monthOf = (iso: string): string =>
  MONTHS[Number(iso.slice(5, 7)) - 1] ?? "";

/** Notifications to the requester as each step is decided. */
export function askNotes(d: DemoData, s: S)
  : (HomeNotification & { href: string })[] {
  const me = personFor(d, s.role);
  const out: (HomeNotification & { href: string })[] = [];
  for (const a of askRows(s)) {
    if (a.employeeId !== me) continue;
    for (const m of a.progress.marks) {
      if (m.verdict === "resent" || m.verdict === "withdrawn") continue;
      // A letter that was issued tells the requester once, at issue.
      if (m.verdict === "signed" && isLetter(a.type) &&
        a.progress.issuedOn !== null && m === a.progress.signed.at(-1)) {
        continue;
      }
      if (m.verdict === "issued") {
        out.push(note(me, `ask-note:${m.seq}`,
          `Your ${a.name.toLowerCase()} has been issued`,
          "Open it to download or print.", m.on, askHref(d, s, a)));
        continue;
      }
      const done = m.verdict === "signed" && (a.wf === undefined
        ? m.order === a.chain.length
        : a.progress.state === "ready" && m === a.progress.marks.at(-1));
      // A letter that is signed waits for HR to issue it: the employee
      // is not sent a download until then.
      const title = m.verdict === "signed" ? (done
        ? isLetter(a.type) ? `Your ${a.name.toLowerCase()} is signed`
          : `Your ${a.name.toLowerCase()} is ready`
        : `${m.name} signed off your ${a.name.toLowerCase()}`)
        : m.verdict === "returned"
          ? `${m.name} returned your ${a.name.toLowerCase()}`
          : `${m.name} declined your ${a.name.toLowerCase()}`;
      const tail = isLetter(a.type) ? "HR issues it to you next."
        : "Open it to download or print.";
      out.push(note(me, `ask-note:${m.seq}`, title, m.comment ?? (done
        ? tail : ""), m.on, askHref(d, s, a)));
    }
  }
  return out;
}

const note = (me: string, id: string, title: string, body: string,
  on: string, href: string): HomeNotification & { href: string } => ({
  id, assigneeId: me, title, body, read: false, level: "info",
  createdOn: { iso: on, display: `${Number(on.slice(8))} ${monthOf(on)}` },
  agoText: "Today", source: { kind: "request", id }, target: href, href });

/** The choices a template's drop-downs start on (nothing typed). */
/**
 * A new request's form starts with nothing chosen: the person picks
 * every drop-down (purpose, embassy, bank, addressee, ...). Send stays
 * off until each one is set. firstChoices is only for seeded history.
 */
export function noChoices(): Partial<Record<AskField, string>> {
  return {};
}

export function firstChoices(d: DemoData, t: RequestTemplate)
  : Partial<Record<AskField, string>> {
  const out: Partial<Record<AskField, string>> = {};
  for (const f of t.fields) {
    const first = d.signing.options(f, t.signing)[0];
    if (first !== undefined) out[f] = first;
  }
  return out;
}
