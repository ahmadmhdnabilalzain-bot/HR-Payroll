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
import type { Lang } from "../i18n/types";
import { mayView, seatOfState } from "../payables/access";
import { meOf } from "../payrun/flow/view";
import { moneyOf, type MoneyView } from "./money";
import { sayIn } from "./words";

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
  /** The money side: acceptances, payable, payment, invoice, close. */
  money: MoneyView;
  /** The seven dated steps of the transaction (LEDGER 24df). */
  milestones: Milestone[];
}

export interface Milestone {
  key: "raised" | "quoted" | "hr" | "fin" | "paid" | "invoiced" | "closed";
  /** The step's name in the reader's language. */
  label: string;
  /** The day it happened, or null while it has not. */
  on: string | null;
  /** The person (or the firm) who did it. */
  who: string | null;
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

export function caseViews(d: DemoData, s: DemoState, lang: Lang = "en")
  : CaseView[] {
  const feed = new Map(expiryFeed(d, s).map((r) => [r.id, r]));
  const today = d.expiry.asOf;
  const day = (iso: string): string => dayText(iso, "en");
  const say = sayIn(lang);
  const dayL = (iso: string): string => dayText(iso, lang);
  const nameOf = (id: string): string => d.employee(id).name[lang];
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
    const money = moneyOf(s, c.id);
    quotes.forEach((q) => {
      log.push({ n: idOf(q.id), when: day(q.on),
        what: `${q.who} attached a ${q.kind}` });
      if (q.days !== null) log.push({ n: idOf(q.id) + 0.05,
        when: dayL(q.on), what: say("h.promised", { n: q.days }) });
      const fin = s.proFinance[q.id];
      if (fin !== undefined) log.push({ n: fin.n, when: dayL(fin.on),
        what: say(fin.outcome === "signed-off" ? "h.finAccepted"
          : "h.finDeclined") });
      if (q.decision !== null) log.push({ n: idOf(q.id) + 0.1,
        when: day(q.decision.on), what: `${cap(q.kind)} ` +
          (q.decision.outcome === "signed-off" ? "signed off"
            : "declined") });
    });
    moves.forEach((m) => log.push({ n: idOf(m.id), when: day(m.on),
      what: m.step === "in-progress" ? "PRO marked the case In progress"
        : m.step === "returned" ? "PRO marked the documents returned"
          : "HR closed the case" }));
    if (money.handoff !== null) log.push({ n: money.handoff.n,
      when: dayL(money.handoff.on), what: say("h.handoff") });
    if (money.payment !== null) log.push({ n: money.payment.n,
      when: dayL(money.payment.on), what: say(money.payment.method ===
        "cheque" ? "h.paidCheque" : "h.paidTransfer") });
    const closeMove = moves.find((m) => m.step === "closed");
    if (money.renewed !== null && closeMove !== undefined) log.push({
      n: idOf(closeMove.id) + 0.1, when: dayL(money.renewed.on),
      what: say("h.renewed", { day: dayL(money.renewed.expiresOn) }) });
    const history = log.sort((a, b) => a.n - b.n).map(({ when, what }) =>
      ({ when, what }));
    const signed = [...quotes].reverse().find((q) =>
      q.decision?.outcome === "signed-off") ?? null;
    const first = quotes.find((q) => q.kind === "quotation");
    const inv = quotes.find((q) => q.kind === "invoice");
    const stamp = (key: Milestone["key"], on: string | null,
      who: string | null): Milestone => ({ key, on, who,
      label: say(`trk.${key}` as "trk.raised") });
    const milestones: Milestone[] = [
      stamp("raised", c.sharedOn, nameOf(c.sharedBy)),
      stamp("quoted", first?.on ?? null, first?.who ?? null),
      stamp("hr", money.hr?.on ?? null,
        money.hr === null ? null : nameOf(money.hr.by)),
      stamp("fin", money.finance?.on ?? null,
        money.finance === null ? null : nameOf(money.finance.by)),
      stamp("paid", money.payment?.on ?? null,
        money.payment === null ? null : nameOf(money.payment.by)),
      stamp("invoiced", inv?.on ?? null, inv?.who ?? null),
      stamp("closed", closeMove?.on ?? null, closeMove?.who ?? null)];
    return { case: c, row, status, seenOn: seen, messages, requests,
      quotes, moves, readyToPay: signed, history, money, milestones,
      closed: status === "closed",
      reminders: reminderPlan(money.promisedBy ?? c.deadline, today,
        status) };
  });
}

export const caseById = (d: DemoData, s: DemoState, id: string,
  lang: Lang = "en"): CaseView | undefined => caseViews(d, s, lang)
  .find((c) => c.case.id === id);

export const caseByToken = (d: DemoData, s: DemoState, token: string,
  lang: Lang = "en"): CaseView | undefined => caseViews(d, s, lang)
  .find((c) => c.case.token === token);

/** The second link, for the invoice, opens the same case. */
export const invoiceToken = (token: string): string => `${token}-inv`;

/** The case an invoice link names: its token with the invoice suffix. */
export const caseByInvoiceToken = (d: DemoData, s: DemoState,
  token: string, lang: Lang = "en"): CaseView | undefined =>
  token.endsWith("-inv") ? caseByToken(d, s, token.slice(0, -4), lang)
    : undefined;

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

/**
 * The bell for the PRO desk. HR hears what the PRO did (a comment, a
 * request, a quotation, the invoice) and what Finance did; a finance
 * seat (or the General manager) hears when a quotation waits for its
 * acceptance, when it sits in payables, and when the invoice arrives.
 */
export function proNotes(d: DemoData, s: DemoState): InboxNote[] {
  const hr = s.role === "hr";
  const fin = !hr && mayView(seatOfState(s));
  if (!hr && !fin) return [];
  const out: InboxNote[] = [];
  const me = hr ? personFor(d, "hr") : meOf(d, s);
  const mine = hr ? "hr" : "fin";
  const add = (id: string, c: ProCase, on: string, title: string,
    body: string, ar?: { title: string; text: string }): void => {
    const base: HomeNotification = { id: `pro:${mine}:${id}`,
      assigneeId: me, createdOn: { iso: on,
        display: dayText(on, "en") }, agoText: dayText(on, "en"),
      level: "info", title, body, read: false,
      source: { kind: "pro", id: c.id }, target: `people/papers/pro/${c.id}` };
    out.push({ ...base, unread: !s.notesRead.includes(base.id),
      href: !hr && s.role !== "gm" ? hrefOf("payables", "bills",
        ...(s.proHandoffs[c.id] === undefined ? []
          : [s.proHandoffs[c.id]?.billId ?? ""]))
        : caseHref(c.id), via: null, ar });
  };
  const of = (id: string): ProCase | undefined =>
    s.proCases.find((c) => c.id === id);
  const hide = (x: string): string => amountsHidden(s) ? maskMoney(x) : x;
  if (hr) {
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
  }
  const en = sayIn("en");
  const ar = sayIn("ar");
  const both = (k: Parameters<typeof en>[0], k2: Parameters<typeof en>[0],
    v: Record<string, string | number>): [string, string,
    { title: string; text: string }] => [en(k, v), en(k2, v),
    { title: ar(k, v), text: ar(k2, v) }];
  for (const c of s.proCases) {
    const m = moneyOf(s, c.id);
    const how = m.payment === null ? "" : m.payment.method === "cheque"
      ? en("pay.byCheque", { no: m.payment.chequeNo })
      : en("pay.byTransfer");
    const howAr = m.payment === null ? "" : m.payment.method === "cheque"
      ? ar("pay.byCheque", { no: m.payment.chequeNo })
      : ar("pay.byTransfer");
    const put = (id: string, on: string, k: Parameters<typeof en>[0],
      k2: Parameters<typeof en>[0], v: Record<string, string | number>,
      vAr: Record<string, string | number> = v): void => {
      const [title, body] = both(k, k2, v);
      add(id, c, on, title, body, { title: ar(k, vAr),
        text: ar(k2, vAr) });
    };
    if (fin && m.hr !== null && m.finance === null &&
      !m.declinedByFinance) put(`ask:${c.id}`, m.hr.on, "n.finAsk",
      "n.finAskBody", { ref: c.ref });
    if (hr && m.finance !== null) put(`fin:${c.id}`, m.finance.on,
      "n.finDone", "n.finDoneBody", { ref: c.ref });
    if (fin && m.handoff !== null && m.payment === null) put(
      `sent:${c.id}`, m.handoff.on, "n.sent", "n.sentBody", { ref: c.ref });
    if (hr && m.payment !== null) put(`paid:${c.id}`, m.payment.on,
      "n.paid", "n.paidBody", { ref: c.ref, how }, { ref: c.ref,
        how: howAr });
    if (m.invoice !== null && m.match !== null) {
      const ok = m.match.flags.length === 0;
      const key = ok ? "n.invOk" : "n.invCheck";
      put(`inv:${c.id}:${m.invoice.id}`, m.invoice.on, "n.invoice",
        "n.invoiceBody", { ref: c.ref, what: en(key) },
        { ref: c.ref, what: ar(key) });
    }
    if (hr && m.renewed !== null) put(`done:${c.id}`, m.renewed.on,
      "n.closed", "n.closedBody", { ref: c.ref,
        day: dayText(m.renewed.expiresOn, "en") },
      { ref: c.ref, day: dayText(m.renewed.expiresOn, "ar") });
  }
  // A follow-up that has come due (shown; the demo sends nothing).
  if (hr) {
    for (const v of caseViews(d, s)) {
      for (const r of v.reminders.filter((x) => x.state === "due")) {
        add(`rem:${v.case.id}:${r.on}`, v.case, r.on,
          `${r.what}: ${v.case.ref}`, `Needed by ${dayText(
            v.money.promisedBy ?? v.case.deadline, "en")}. Follow up in ` +
            "the case.");
      }
    }
  }
  return out;
}
