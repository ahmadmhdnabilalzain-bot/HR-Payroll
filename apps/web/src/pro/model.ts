import { addDays } from "@payroll/engine";
import type { HomeNotification } from "../demo/data/home-types";
import type { ProCompany, ProStep, RequiredDoc } from "../demo/data/pro-types";
import type { DemoData } from "../demo/data/types";
import type {
  ProAnswer,
  ProCase,
  ProDecision,
  ProMessage,
  ProMove,
  ProQuote,
  ProRequest,
} from "../demo/pro-state";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { countryName, dayText } from "../people/words";
import { expiryFeed, type ExpiryView } from "../people/expiry/model";
import type { InboxNote } from "../home/inbox/model";
import { amountsHidden, maskMoney } from "../ui/mask";

/**
 * The PRO desk's selectors over the demo store: the case package, the
 * email, a case's steps, what to flag on a quotation, the automatic
 * reminders and the bell lines. Pure functions of (data, state). The
 * package is built from an allow-list: no salary, bank account or full
 * ID number can reach it (tests/unit/pro-package.test.ts).
 */

/** Where HR works a case (`#/people/papers/pro/<case>`). */
export const caseHref = (id?: string): string => id === undefined
  ? hrefOf("people", "papers", "pro")
  : hrefOf("people", "papers", "pro", id);

/** The link the PRO gets: the hash only (the email adds the base). */
export const portalHash = (token: string): string => hrefOf("pro", token);

/** The firm HR assigned in Setup, else the data's default; null when
 * HR set the company to have no PRO. */
export function assignedPro(d: DemoData, s: DemoState): ProCompany | null {
  if (s.proAssigned === "none") return null;
  return s.proAssigned ?? d.pro.directory.find((p) =>
    p.id === d.pro.defaultId) ?? d.pro.directory[0]!;
}

// The package -------------------------------------------------------

export interface PackagePerson {
  name: string;
  staffNumber: string;
  nationality: string;
  jobTitle: string;
  passportNumber: string;
  sponsor: string;
  contact: string;
}

export interface ProPackage {
  ref: string;
  requestType: string;
  holder: string;
  paper: { kind: string; number: string; issuedOn: string;
    expiresOn: string; daysLeft: number; when: string; bucket: string };
  /** Null for a company paper (the company is the holder). */
  person: PackagePerson | null;
  sponsor: string;
  docs: RequiredDoc[];
  urgencyWord: string;
  deadline: string;
  note: string;
}

/** The package for a paper, from the data. Prefilled; HR adds a note. */
export function buildPackage(d: DemoData, row: ExpiryView, opts: {
  ref: string; note: string; deadline?: string }): ProPackage {
  const p = row.employeeId === null ? null : d.people.person(row.employeeId);
  const passport = row.employeeId === null ? undefined
    : d.expiry.feed().find((r) => r.employeeId === row.employeeId &&
      r.kind === "passport");
  const sponsor = d.companyName.en;
  return {
    ref: opts.ref,
    requestType: d.pro.requestType(row.kind),
    holder: row.holderName,
    paper: { kind: row.display.kind, number: row.numberMasked,
      issuedOn: d.pro.issueDate(row), expiresOn: row.expiresOn,
      daysLeft: row.daysLeft, when: row.display.when,
      bucket: row.display.bucket },
    person: p === null ? null : { name: p.name.en, staffNumber: p.number,
      nationality: countryName(p.nationality, "en"), jobTitle: p.role.en,
      passportNumber: passport?.numberMasked ?? "Not on file",
      sponsor, contact: p.email },
    sponsor,
    docs: d.pro.requiredDocs(row),
    urgencyWord: d.pro.urgencyWord[d.pro.urgency(row.daysLeft)],
    deadline: opts.deadline ?? d.pro.deadline(row),
    note: opts.note,
  };
}

export const attached = (pkg: ProPackage): RequiredDoc[] =>
  pkg.docs.filter((x) => x.onFile);
export const missing = (pkg: ProPackage): RequiredDoc[] =>
  pkg.docs.filter((x) => !x.onFile);

export interface ProEmail { to: string; subject: string; body: string }

/** The email exactly as the PRO would get it. */
export function buildEmail(pkg: ProPackage, pro: ProCompany, link: string,
  from: { name: string; role: string }, company: string): ProEmail {
  const day = (iso: string): string => dayText(iso, "en");
  const lines = [`Dear ${pro.contactName},`, "",
    `${company} asks ${pro.name} to handle this case: ` +
    `${pkg.requestType} for ${pkg.holder}.`, "",
    `Case reference: ${pkg.ref}`,
    `Paper: ${pkg.paper.kind}, number ${pkg.paper.number}`,
    `Issued: ${day(pkg.paper.issuedOn)}`,
    `Ends: ${day(pkg.paper.expiresOn)} (${pkg.paper.when.toLowerCase()})`,
    `Urgency: ${pkg.urgencyWord}`,
    `Needed by: ${day(pkg.deadline)}`, ""];
  if (pkg.person !== null) {
    lines.push("Employee", `  Name: ${pkg.person.name}`,
      `  Nationality: ${pkg.person.nationality}`,
      `  Job title: ${pkg.person.jobTitle}`,
      `  Passport number: ${pkg.person.passportNumber}`,
      `  Sponsor: ${pkg.person.sponsor}`,
      `  Contact: ${pkg.person.contact}`, "");
  }
  const on = attached(pkg);
  const off = missing(pkg);
  lines.push(`Documents attached from our record (${on.length}):`,
    ...on.map((x) => `  - ${x.label}`),
    `Still to come (${off.length}):`,
    ...(off.length === 0 ? ["  - nothing"]
      : off.map((x) => `  - ${x.label}`)), "");
  if (pkg.note.trim() !== "") {
    lines.push("Note from HR:", `  ${pkg.note.trim()}`, "");
  }
  lines.push("Open the case to check the documents, add comments or " +
    "requests, and attach your quotation or invoice:", link, "",
  "This link opens only this case.", "",
  `Regards,`, `${from.name}, ${from.role}`, company);
  return { to: `${pro.contactName} <${pro.email}>`,
    subject: `${pkg.ref}: ${pkg.requestType}, ${pkg.holder} ` +
      `(${pkg.paper.when.toLowerCase()})`, body: lines.join("\n") };
}

// A case ------------------------------------------------------------

export interface QuoteView extends ProQuote {
  decision: ProDecision | null;
  /** What looks wrong, said plainly (never blocks the sign-off). */
  flags: string[];
}

export interface RequestView extends ProRequest {
  answer: ProAnswer | null;
}

export interface CaseView {
  case: ProCase;
  row: ExpiryView | undefined;
  status: ProStep;
  seenOn: string | null;
  messages: ProMessage[];
  requests: RequestView[];
  quotes: QuoteView[];
  moves: ProMove[];
  /** The signed-off quotation or invoice HR can now pay. */
  readyToPay: QuoteView | null;
  closed: boolean;
  history: { when: string; what: string }[];
  reminders: Reminder[];
}

/** The state a case has reached, from what happened. */
export function stepOf(s: DemoState, c: ProCase): ProStep {
  const has = (x: ProMove["step"]): boolean => s.proMoves.some((m) =>
    m.caseId === c.id && m.step === x);
  const qs = s.proQuotes.filter((q) => q.caseId === c.id);
  if (has("closed")) return "closed";
  if (has("returned")) return "returned";
  if (has("in-progress")) return "in-progress";
  if (qs.some((q) => s.proDecisions[q.id]?.outcome === "signed-off")) {
    return "signed-off";
  }
  if (qs.length > 0) return "quoted";
  return s.proSeen[c.id] === undefined ? "shared" : "seen";
}

/** Two flags: a total over the usual range, and a likely duplicate. */
export function quoteFlags(d: DemoData, s: DemoState, q: ProQuote,
  kind: ExpiryView["kind"] | undefined): string[] {
  const out: string[] = [];
  if (kind !== undefined && d.pro.isHigh(kind, q.total)) {
    out.push("Higher than the usual range for this paper. Ask the PRO " +
      "to explain the fees before signing off.");
  }
  const c = s.proCases.find((x) => x.id === q.caseId);
  const twin = s.proQuotes.find((x) => x.id !== q.id && x.total === q.total
    && (x.caseId === q.caseId ? x.kind === q.kind
      : s.proCases.find((y) => y.id === x.caseId)?.pro.id === c?.pro.id &&
        x.description.trim().toLowerCase() ===
        q.description.trim().toLowerCase()));
  if (twin !== undefined) {
    out.push("Looks like a duplicate of an earlier quotation or " +
      "invoice with the same total.");
  }
  return out;
}

export interface Reminder { on: string; what: string;
  state: "scheduled" | "due" | "stopped" }

/**
 * The automatic follow-up: a reminder to the PRO three days before the
 * deadline, an escalation to the HR manager the day before, and again
 * once it is overdue. Nothing is sent in the demo; the plan is shown so
 * no one has to remember. It stops once the papers are returned.
 */
export function reminderPlan(deadline: string, today: string,
  step: ProStep): Reminder[] {
  const done = step === "returned" || step === "closed";
  const plan: [string, string][] = [
    [addDays(deadline, -3), "Reminder to the PRO"],
    [addDays(deadline, -1), "Escalated to the HR manager"],
    [addDays(deadline, 1), "Overdue: escalated to the General manager"]];
  return plan.map(([on, what]): Reminder => ({ on, what,
    state: done ? "stopped" : on <= today ? "due" : "scheduled" }));
}

export function caseViews(d: DemoData, s: DemoState): CaseView[] {
  const feed = new Map(expiryFeed(d, s).map((r) => [r.id, r]));
  const today = d.expiry.asOf;
  const day = (iso: string): string => dayText(iso, "en");
  return s.proCases.map((c): CaseView => {
    const row = feed.get(c.rowId);
    const messages = s.proMessages.filter((m) => m.caseId === c.id);
    const requests = s.proRequests.filter((r) => r.caseId === c.id)
      .map((r): RequestView => ({ ...r, answer: s.proAnswers[r.id] ?? null }));
    const quotes = s.proQuotes.filter((q) => q.caseId === c.id)
      .map((q): QuoteView => ({ ...q, decision: s.proDecisions[q.id] ?? null,
        flags: quoteFlags(d, s, q, row?.kind) }));
    const moves = s.proMoves.filter((m) => m.caseId === c.id);
    const status = stepOf(s, c);
    const idOf = (id: string): number => Number(id.split("-")[1] ?? 0);
    const cap = (w: string): string => `${w[0]!.toUpperCase()}${w.slice(1)}`;
    const log: { n: number; when: string; what: string }[] = [
      { n: 0, when: day(c.sharedOn), what: `Shared with ${c.pro.name}` }];
    const seen = s.proSeen[c.id] ?? null;
    if (seen !== null) log.push({ n: 0.5, when: day(seen),
      what: "Opened by the PRO" });
    messages.forEach((m) => log.push({ n: idOf(m.id), when: day(m.on),
      what: `${m.who} wrote a comment` }));
    requests.forEach((r) => {
      log.push({ n: idOf(r.id), when: day(r.on),
        what: `Request: ${d.pro.askWord[r.kind]}` });
      if (r.answer !== null) log.push({ n: idOf(r.id) + 0.1,
        when: day(r.answer.on), what: r.answer.outcome === "sent"
          ? "HR sent what was asked" : "HR declined the request" });
    });
    quotes.forEach((q) => {
      log.push({ n: idOf(q.id), when: day(q.on),
        what: `${q.who} attached a ${q.kind}` });
      if (q.decision !== null) log.push({ n: idOf(q.id) + 0.1,
        when: day(q.decision.on), what: `${cap(q.kind)} ` +
          (q.decision.outcome === "signed-off" ? "signed off"
            : "declined") });
    });
    moves.forEach((m) => log.push({ n: idOf(m.id), when: day(m.on),
      what: m.step === "in-progress" ? "PRO marked the case In progress"
        : m.step === "returned" ? "PRO marked the documents returned"
          : "HR closed the case" }));
    const history = log.sort((a, b) => a.n - b.n).map(({ when, what }) =>
      ({ when, what }));
    const signed = [...quotes].reverse().find((q) =>
      q.decision?.outcome === "signed-off") ?? null;
    return { case: c, row, status, seenOn: seen, messages, requests,
      quotes, moves, readyToPay: signed, history,
      closed: status === "closed",
      reminders: reminderPlan(c.deadline, today, status) };
  });
}

export const caseById = (d: DemoData, s: DemoState, id: string)
  : CaseView | undefined => caseViews(d, s).find((c) => c.case.id === id);

export const caseByToken = (d: DemoData, s: DemoState, token: string)
  : CaseView | undefined => caseViews(d, s).find((c) =>
  c.case.token === token);

/** The case still open for a paper, if HR shared it. */
export const activeCaseFor = (d: DemoData, s: DemoState, rowId: string)
  : CaseView | undefined => caseViews(d, s).find((c) =>
  c.case.rowId === rowId && !c.closed);

/** "With PRO: Gulf Gate Document Services, since 27 October". */
export function withProLine(c: CaseView): string {
  return `With PRO: ${c.case.pro.name}, since ${dayText(c.case.sharedOn,
    "en")}`;
}

/** Cases open now (the GM's "HR is handling" line for the PRO). */
export const openCaseCount = (d: DemoData, s: DemoState): number =>
  caseViews(d, s).filter((c) => !c.closed).length;

// A draft reply to a request ------------------------------------------

export interface ReplyDraft {
  text: string;
  /** The file the draft would send from the record, or null. */
  fileName: string | null;
  /** What the draft leans towards: send what is asked, or decline. */
  lean: "sent" | "declined";
}

/**
 * HR's reply, drafted from the data so no one writes it from nothing:
 * a missing document is sent when it is on file, an authorisation
 * letter is drafted for the case, and a payment advance waits for a
 * signed-off quotation (money is never moved without a sign-off).
 */
export function draftReply(d: DemoData, c: CaseView, r: ProRequest)
  : ReplyDraft {
  const pkg = c.row === undefined ? undefined
    : buildPackage(d, c.row, { ref: c.case.ref, note: "" });
  if (r.kind === "authorisation-letter") {
    return { text: `The authorisation letter for ${c.case.ref} is ` +
      "attached. It names your firm and this case only.",
    fileName: `authorisation-${c.case.ref}.pdf`, lean: "sent" };
  }
  if (r.kind === "payment-advance") {
    return c.readyToPay === null
      ? { text: "We cannot book an advance before a quotation is " +
        "signed off. Please attach your quotation first.", fileName: null,
      lean: "declined" }
      : { text: "The quotation is signed off. Finance books the " +
        "advance on its next run and will confirm here.", fileName: null,
      lean: "sent" };
  }
  const want = r.detail.toLowerCase();
  const hit = pkg?.docs.find((x) => want.includes(x.label.toLowerCase()));
  if (hit?.file !== undefined && hit.file !== null) {
    return { text: `${hit.label} is attached from our record.`,
      fileName: hit.file.name, lean: "sent" };
  }
  return { text: "We do not hold this yet. We will ask the holder and " +
    "send it here.", fileName: null, lean: "declined" };
}

// The bell ----------------------------------------------------------

/** HR's bell: what the PRO did since (a comment, a request, a quote). */
export function proNotes(d: DemoData, s: DemoState): InboxNote[] {
  if (s.role !== "hr") return [];
  const out: InboxNote[] = [];
  const add = (id: string, c: ProCase, on: string, title: string,
    body: string): void => {
    const base: HomeNotification = { id: `pro:${id}`,
      assigneeId: personFor(d, "hr"), createdOn: { iso: on,
        display: dayText(on, "en") }, agoText: dayText(on, "en"),
      level: "info", title, body, read: false,
      source: { kind: "pro", id: c.id }, target: `people/papers/pro/${c.id}` };
    out.push({ ...base, unread: !s.notesRead.includes(base.id),
      href: caseHref(c.id), via: null });
  };
  const of = (id: string): ProCase | undefined =>
    s.proCases.find((c) => c.id === id);
  const hide = (x: string): string => amountsHidden(s) ? maskMoney(x) : x;
  for (const m of s.proMessages) {
    const c = of(m.caseId);
    if (m.from === "pro" && c !== undefined) add(m.id, c, m.on,
      `${c.pro.name} commented`, `${c.ref}: ${hide(m.text)}`);
  }
  for (const r of s.proRequests) {
    const c = of(r.caseId);
    if (c !== undefined) add(r.id, c, r.on,
      `${c.pro.name} made a request`, `${c.ref}: ${d.pro.askWord[r.kind]}`);
  }
  for (const q of s.proQuotes) {
    const c = of(q.caseId);
    if (c !== undefined) add(q.id, c, q.on, `${c.pro.name} attached a ` +
      `${q.kind}`, `${c.ref}: waiting for your sign-off`);
  }
  // A follow-up that has come due (shown; the demo sends nothing).
  for (const v of caseViews(d, s)) {
    for (const r of v.reminders.filter((x) => x.state === "due")) {
      add(`rem:${v.case.id}:${r.on}`, v.case, r.on,
        `${r.what}: ${v.case.ref}`, `Needed by ${dayText(v.case.deadline,
          "en")}. Follow up in the case.`);
    }
  }
  return out;
}
