import {
  CrmTemplate as CrmTemplateSchema,
  CrmTemplateEdits,
  type CrmQuote,
  type CrmQuoteLine,
  type CrmQuoteVersion,
  type CrmRenewal,
  type CrmTemplate,
} from "../api/contract";
import {
  nudgeSchedule,
  quoteRoute,
  quoteTotals,
  quoteValidUntil,
  renewalDates,
  signOffCheck,
  stageGate,
} from "@payroll/engine/crm";
import { cleanReason, isDeclineReason } from "../demo/decline-reason";
import type { GrantId } from "../nav/seats";
import type { CrmAction, QuoteInput } from "./actions";
import {
  crmAccess,
  mayEdit,
  mayManage,
  mayWork,
  seatOfState,
  type CrmAccess,
  type Seat,
} from "./access";
import type { CrmSlice, CrmState, World } from "./model";
import { convertQuote, salesPort } from "./ports";
import {
  clean, cleanValues, emailOk, event, isDay, isFils, mk, peek, phoneOk,
  put,
} from "./state-util";
import { allTemplates, resolveTemplate, templateById } from "./templates";
import {
  attachmentsOf, companyOf, contactOf, quoteTotal, recordExists, world,
} from "./world";

export { CRM_TYPES } from "./actions";
export type { CrmAction } from "./actions";

/** The state plus the seat the signed-in person holds. */
export type CrmHost = CrmSlice & { role: Seat["role"];
  seatGrants: readonly GrantId[]; readOnly: boolean };

type A<T extends CrmAction["type"]> = Extract<CrmAction, { type: T }>;

interface Cx { d: CrmState; w: World; tpl: CrmTemplate; acc: CrmAccess }

const TRN = /^\d{15}$/;
const MAX_LINES = 50;
const firstOpen = (t: CrmTemplate): string =>
  t.stages.find((x) => x.kind === "open")?.id ?? t.stages[0]!.id;

type Gate = ReturnType<typeof stageGate>;

function gateOf(w: World, tpl: CrmTemplate, oppId: string, stage: string):
  Gate {
  const o = w.opps.find((x) => x.id === oppId);
  if (o === undefined) return { ok: false, missingAttachments: [],
    missingFields: [], unknownStage: true };
  const values: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(o.values)) {
    if (v !== "") values[k] = v;
  }
  return stageGate(tpl, stage, { values, attachmentKinds:
    attachmentsOf(w, "opportunity", oppId).map((x) => x.kind) });
}

/** May this opportunity enter the stage? Screens show the reason
 * before they dispatch; the reducer asks the same question. */
export const moveCheck = (s: CrmState, oppId: string, stage: string):
  Gate => gateOf(world(s), resolveTemplate(s), oppId, stage);

/* ---- the template ---------------------------------------------------- */

function tplSet(c: Cx, a: A<"crm-template-set">): boolean {
  if (!mayManage(c.acc) || templateById(c.d, a.id) === undefined) {
    return false;
  }
  c.d.settings = { templateId: a.id, edits: null };
  return true;
}

function tplEdit(c: Cx, a: A<"crm-template-edit">): boolean {
  if (!mayManage(c.acc)) return false;
  const next = { ...c.d.settings, edits: a.edits };
  if (a.edits !== null) {
    if (!CrmTemplateEdits.safeParse(a.edits).success) return false;
    const cand = resolveTemplate({ ...c.d, settings: next });
    if (!CrmTemplateSchema.safeParse(cand).success) return false;
    const ids = new Set(cand.stages.map((x) => x.id));
    if (c.w.opps.some((o) => !ids.has(o.stage))) return false;
  }
  c.d.settings = next;
  return true;
}

function tplAdd(c: Cx, a: A<"crm-template-add">): boolean {
  const t = CrmTemplateSchema.safeParse(a.template);
  if (!mayManage(c.acc) || !t.success) return false;
  if (allTemplates(c.d).some((x) => x.id === t.data.id)) return false;
  c.d.customTemplates = [...c.d.customTemplates, t.data];
  return true;
}

/* ---- companies, contacts, leads --------------------------------------- */

function companySave(c: Cx, a: A<"crm-company-save">): boolean {
  const i = a.company;
  const base = c.w.companies.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined ||
    !mayEdit(c.acc, a.by, base.owner))) return false;
  const name = clean(i.name, 160);
  const trn = i.trn.replace(/\s+/g, "");
  if (name === "" || (trn !== "" && !TRN.test(trn))) return false;
  const id = base?.id ?? mk(c.d, "company");
  c.d.companies = put(c.d.companies, { id, name,
    nameAr: clean(i.nameAr, 160), trn, city: clean(i.city, 80),
    owner: base?.owner ?? a.by, on: base?.on ?? a.on,
    customerId: base?.customerId ?? null });
  event(c.d, "company", id, a.by, a.on, base === undefined ? "created"
    : "edited", name);
  return true;
}

function contactSave(c: Cx, a: A<"crm-contact-save">): boolean {
  const i = a.contact;
  const base = c.w.contacts.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined ||
    !mayEdit(c.acc, a.by, base.owner))) return false;
  const name = clean(i.name, 120);
  const email = clean(i.email, 120);
  const phone = clean(i.phone, 30);
  if (name === "" || !emailOk(email) || !phoneOk(phone)) return false;
  if (i.companyId !== null && companyOf(c.w, i.companyId) === undefined) {
    return false;
  }
  const id = base?.id ?? mk(c.d, "contact");
  c.d.contacts = put(c.d.contacts, { id, name, title: clean(i.title, 80),
    companyId: i.companyId, email, phone, owner: base?.owner ?? a.by,
    on: base?.on ?? a.on });
  event(c.d, "contact", id, a.by, a.on, base === undefined ? "created"
    : "edited", name);
  return true;
}

function leadSave(c: Cx, a: A<"crm-lead-save">): boolean {
  const i = a.lead;
  const base = c.w.leads.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined || base.state === "converted" ||
    !mayEdit(c.acc, a.by, base.owner))) return false;
  const name = clean(i.name, 160);
  const email = clean(i.email, 120);
  const phone = clean(i.phone, 30);
  const values = cleanValues(i.values, c.tpl, "lead");
  if (name === "" || !emailOk(email) || !phoneOk(phone) ||
    values === null) return false;
  if (!c.tpl.leadSources.some((x) => x.id === i.source) ||
    !c.tpl.offerTypes.some((x) => x.id === i.offerType)) return false;
  const id = base?.id ?? mk(c.d, "lead");
  c.d.leads = put(c.d.leads, { id, name,
    contactName: clean(i.contactName, 120), email, phone,
    source: i.source, offerType: i.offerType,
    state: base?.state ?? "new", owner: base?.owner ?? a.by,
    on: base?.on ?? a.on, values, note: clean(i.note, 2000),
    reason: base?.reason ?? "", companyId: null, contactId: null,
    oppId: null });
  event(c.d, "lead", id, a.by, a.on, base === undefined ? "created"
    : "edited", name);
  return true;
}

function leadState(c: Cx, a: A<"crm-lead-state">): boolean {
  const l = c.w.leads.find((x) => x.id === a.id);
  if (l === undefined || l.state === "converted" || l.state === a.state ||
    !mayEdit(c.acc, a.by, l.owner)) return false;
  const reason = clean(a.reason, 40);
  if (a.state === "disqualified" &&
    !c.tpl.lostReasons.some((x) => x.id === reason)) return false;
  c.d.leads = put(c.d.leads, { ...l, state: a.state,
    reason: a.state === "disqualified" ? reason : "" });
  event(c.d, "lead", l.id, a.by, a.on, "state", a.state === "disqualified"
    ? `${a.state}: ${reason}` : a.state);
  return true;
}

function leadConvert(c: Cx, a: A<"crm-lead-convert">): boolean {
  const l = c.w.leads.find((x) => x.id === a.id);
  if (l === undefined || l.state === "converted" ||
    l.state === "disqualified" || !mayEdit(c.acc, a.by, l.owner)) {
    return false;
  }
  const oppName = clean(a.oppName, 160);
  if (oppName === "" || !isFils(a.value) || !isDay(a.closeBy)) return false;
  const d = c.d;
  const companyId = mk(d, "company");
  const contactId = mk(d, "contact");
  const oppId = mk(d, "opp");
  const stage = firstOpen(c.tpl);
  d.companies = put(d.companies, { id: companyId, name: l.name,
    nameAr: "", trn: "", city: "", owner: l.owner, on: a.on,
    customerId: null });
  d.contacts = put(d.contacts, { id: contactId,
    name: l.contactName === "" ? l.name : l.contactName, title: "",
    companyId, email: l.email, phone: l.phone, owner: l.owner,
    on: a.on });
  d.opps = put(d.opps, { id: oppId, name: oppName, companyId, contactId,
    leadId: l.id, offerType: l.offerType, stage, value: a.value,
    closeBy: a.closeBy, owner: l.owner, on: a.on,
    values: Object.fromEntries(Object.entries(l.values).filter(([k]) =>
      c.tpl.fields.some((f) => f.key === k && f.appliesTo !== "lead"))),
    note: l.note, lostReason: "", closedOn: null, termMonths: null,
    renewsOppId: null });
  d.leads = put(d.leads, { ...l, state: "converted", companyId,
    contactId, oppId });
  event(d, "lead", l.id, a.by, a.on, "converted", oppName);
  event(d, "company", companyId, a.by, a.on, "created", l.name);
  event(d, "contact", contactId, a.by, a.on, "created", l.contactName);
  event(d, "opportunity", oppId, a.by, a.on, "created", stage);
  return true;
}

/* ---- opportunities ---------------------------------------------------- */

function oppSave(c: Cx, a: A<"crm-opp-save">): boolean {
  const i = a.opp;
  const base = c.w.opps.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined ||
    !mayEdit(c.acc, a.by, base.owner))) return false;
  const name = clean(i.name, 160);
  const values = cleanValues(i.values, c.tpl, "opportunity");
  if (name === "" || values === null || !isFils(i.value) ||
    !isDay(i.closeBy)) return false;
  if (!c.tpl.offerTypes.some((x) => x.id === i.offerType)) return false;
  if ((i.companyId !== null && companyOf(c.w, i.companyId) === undefined)
    || (i.contactId !== null && contactOf(c.w, i.contactId) === undefined)
  ) return false;
  const t = i.termMonths;
  if (t !== null && !(Number.isSafeInteger(t) && t >= 1 && t <= 120)) {
    return false;
  }
  const id = base?.id ?? mk(c.d, "opp");
  c.d.opps = put(c.d.opps, { id, name, companyId: i.companyId,
    contactId: i.contactId, leadId: base?.leadId ?? null,
    offerType: i.offerType, stage: base?.stage ?? firstOpen(c.tpl),
    value: i.value, closeBy: i.closeBy, owner: base?.owner ?? a.by,
    on: base?.on ?? a.on, values, note: clean(i.note, 2000),
    lostReason: base?.lostReason ?? "", closedOn: base?.closedOn ?? null,
    termMonths: t, renewsOppId: base?.renewsOppId ?? null });
  event(c.d, "opportunity", id, a.by, a.on, base === undefined
    ? "created" : "edited", base?.stage ?? firstOpen(c.tpl));
  return true;
}

/** The term a won opportunity runs, in months, or null (no renewal). */
function termOf(c: Cx, o: { termMonths: number | null;
  offerType: string }): number | null {
  const r = c.tpl.renewal;
  return o.termMonths ?? c.tpl.offerTypes.find((x) =>
    x.id === o.offerType)?.termMonths ?? r.termMonths;
}

function oppMove(c: Cx, a: A<"crm-opp-move">): boolean {
  const o = c.w.opps.find((x) => x.id === a.id);
  const st = c.tpl.stages.find((x) => x.id === a.stage);
  if (o === undefined || st === undefined || o.stage === a.stage ||
    !mayEdit(c.acc, a.by, o.owner)) return false;
  if (!gateOf(c.w, c.tpl, o.id, a.stage).ok) return false;
  const reason = clean(a.lostReason, 40);
  if (st.kind === "lost" &&
    !c.tpl.lostReasons.some((x) => x.id === reason)) return false;
  const d = c.d;
  const was = c.tpl.stages.find((x) => x.id === o.stage)?.kind ?? "open";
  d.opps = put(d.opps, { ...o, stage: a.stage,
    lostReason: st.kind === "lost" ? reason : "",
    closedOn: st.kind === "open" ? null : a.on });
  event(d, "opportunity", o.id, a.by, a.on, st.kind === "open" ? "moved"
    : st.kind, st.kind === "lost" ? reason : a.stage);
  const mine = c.w.renewals.filter((r) => r.oppId === o.id &&
    r.state === "open" && r.renewalOppId === null);
  if (was === "won" && st.kind !== "won") {
    const gone = new Set(mine.map((r) => r.id));
    d.renewals = d.renewals.filter((r) => !gone.has(r.id));
  }
  if (st.kind !== "open") {
    for (const r of c.w.renewals.filter((x) => x.renewalOppId === o.id &&
      x.state === "open")) {
      d.renewals = put(d.renewals, { ...r,
        state: st.kind === "won" ? "renewed" : "lost" });
      event(d, "renewal", r.id, a.by, a.on, st.kind === "won"
        ? "renewed" : "renewal-lost", o.name);
    }
  }
  const term = termOf(c, o);
  if (st.kind === "won" && c.tpl.renewal.enabled && term !== null &&
    !c.w.renewals.some((r) => r.oppId === o.id && r.state === "open")) {
    const dates = renewalDates(a.on, term, c.tpl.renewal.remindDaysBefore);
    const id = mk(d, "renewal");
    const owner = c.tpl.renewal.ownerRole === "sales_manager" &&
      mayManage(c.acc) ? a.by : o.owner;
    d.renewals = put(d.renewals, { id, oppId: o.id, dueOn: dates.dueOn,
      remindOn: dates.remindOn, state: "open", owner, on: a.on,
      renewalOppId: null });
    event(d, "renewal", id, a.by, a.on, "created", dates.dueOn);
  }
  return true;
}

/* ---- activities, attachments, notes ------------------------------------ */

function activityAdd(c: Cx, a: A<"crm-activity-add">): boolean {
  const i = a.activity;
  const type = c.tpl.activityTypes.find((x) => x.id === i.type);
  const subject = clean(i.subject, 160);
  const owner = clean(i.owner, 40);
  if (type === undefined || subject === "" || owner === "" ||
    !recordExists(c.w, i.recordKind, i.recordId)) return false;
  if (i.due !== null && !isDay(i.due)) return false;
  if (c.acc === "rep" && owner !== a.by) return false;
  const id = mk(c.d, "activity");
  c.d.activities = put(c.d.activities, { id, type: type.id,
    kind: type.kind, subject, note: clean(i.note, 2000),
    recordKind: i.recordKind, recordId: i.recordId, owner, due: i.due,
    doneOn: null, doneBy: null, by: a.by, on: a.on, origin: "hand" });
  event(c.d, i.recordKind, i.recordId, a.by, a.on, "activity", subject);
  return true;
}

function activityDone(c: Cx, a: A<"crm-activity-done"> |
  A<"crm-activity-reopen">): boolean {
  const x = c.w.activities.find((y) => y.id === a.id);
  const done = a.type === "crm-activity-done";
  if (x === undefined || (x.doneOn !== null) === done ||
    !(mayManage(c.acc) || x.owner === a.by || x.by === a.by)) return false;
  c.d.activities = put(c.d.activities, { ...x,
    doneOn: done ? a.on : null, doneBy: done ? a.by : null });
  event(c.d, x.recordKind, x.recordId, a.by, a.on, done ? "done"
    : "reopened", x.subject);
  return true;
}

function attach(c: Cx, a: A<"crm-attach">): boolean {
  const name = clean(a.name, 160);
  if (name === "" || !recordExists(c.w, a.recordKind, a.recordId) ||
    !c.tpl.attachmentKinds.some((x) => x.id === a.kind)) return false;
  c.d.attachments = put(c.d.attachments, { id: mk(c.d, "attachment"),
    kind: a.kind, name, recordKind: a.recordKind, recordId: a.recordId,
    by: a.by, on: a.on });
  event(c.d, a.recordKind, a.recordId, a.by, a.on, "attached", name);
  return true;
}

/** Only an attachment made in the demo can be taken off; the seeded
 * ones are the desk's own file and stay. */
function detach(c: Cx, a: A<"crm-detach">): boolean {
  const x = c.d.attachments.find((y) => y.id === a.id);
  if (x === undefined || !(mayManage(c.acc) || x.by === a.by)) return false;
  c.d.attachments = c.d.attachments.filter((y) => y.id !== a.id);
  event(c.d, x.recordKind, x.recordId, a.by, a.on, "detached", x.name);
  return true;
}

function note(c: Cx, a: A<"crm-note">): boolean {
  const text = clean(a.text, 400);
  if (text === "" || !recordExists(c.w, a.recordKind, a.recordId)) {
    return false;
  }
  event(c.d, a.recordKind, a.recordId, a.by, a.on, "note", text);
  return true;
}

/* ---- quotations -------------------------------------------------------- */

function linesOf(c: Cx, lines: QuoteInput["lines"]):
  CrmQuoteLine[] | null {
  if (lines.length === 0 || lines.length > MAX_LINES) return null;
  const out: CrmQuoteLine[] = [];
  for (const l of lines) {
    const description = clean(l.description, 200);
    if (description === "" ||
      !c.tpl.offerTypes.some((o) => o.id === l.offerType) ||
      !Number.isSafeInteger(l.qtyMilli) || l.qtyMilli < 1 ||
      l.qtyMilli > 1_000_000_000 || !isFils(l.unit) ||
      !Number.isSafeInteger(l.discountBp) || l.discountBp < 0 ||
      l.discountBp > 10_000) return null;
    out.push({ id: mk(c.d, "line"), offerType: l.offerType, description,
      qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp });
  }
  return out;
}

function totalOf(lines: CrmQuoteLine[], vat: number): number | null {
  try {
    const t = quoteTotals(lines.map((l) => ({ id: l.id,
      qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })), vat)
      .total;
    return isFils(t) ? t : null;
  } catch {
    return null;
  }
}

function quoteSave(c: Cx, a: A<"crm-quote-save">): boolean {
  const i = a.quote;
  const base = c.w.quotes.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined || base.state !== "draft" ||
    !mayEdit(c.acc, a.by, base.by))) return false;
  const opp = c.w.opps.find((x) => x.id === (base?.oppId ?? i.oppId));
  if (opp === undefined ||
    (base === undefined && !mayEdit(c.acc, a.by, opp.owner))) return false;
  const lines = linesOf(c, i.lines);
  if (lines === null || totalOf(lines, c.tpl.quote.vatPercent) === null) {
    return false;
  }
  const until = i.validUntil === "" ? quoteValidUntil(a.on,
    c.tpl.quote.validityDays) : i.validUntil;
  if (!isDay(until) || until < a.on) return false;
  const v: CrmQuoteVersion = { n: base?.current.n ?? 1, lines,
    validUntil: until, by: a.by, on: a.on, note: clean(i.note, 2000) };
  if (base !== undefined) {
    c.d.quotes = put(c.d.quotes, { ...base, current: v });
    event(c.d, "quote", base.id, a.by, a.on, "edited", base.ref);
    return true;
  }
  const id = mk(c.d, "quote");
  const ref = `Q-${id.slice(-4)}`;
  c.d.quotes = put(c.d.quotes, { id, ref, oppId: opp.id,
    companyId: opp.companyId, contactId: opp.contactId, current: v,
    history: [], state: "draft", by: a.by, on: a.on, submittedBy: null,
    needs: null, decidedBy: null, decidedOn: null, decideReason: "",
    sentOn: null, answeredOn: null, nudges: [], customerId: null,
    invoiceDraftId: null });
  event(c.d, "quote", id, a.by, a.on, "created", ref);
  return true;
}

const quoteBy = (c: Cx, id: string, a: { by: string }): CrmQuote |
  undefined => {
  const q = c.w.quotes.find((x) => x.id === id);
  return q !== undefined && mayEdit(c.acc, a.by, q.by) ? q : undefined;
};

function quoteSubmit(c: Cx, a: A<"crm-quote-submit">): boolean {
  const q = quoteBy(c, a.id, a);
  if (q === undefined || q.state !== "draft") return false;
  const total = quoteTotal(q, c.tpl).total;
  const needs = quoteRoute(total, c.tpl.quote.tiers);
  const direct = needs === null;
  c.d.quotes = put(c.d.quotes, { ...q, needs, submittedBy: a.by,
    state: direct ? "signed-off" : "waiting", decidedBy: null,
    decidedOn: direct ? a.on : null, decideReason: "" });
  event(c.d, "quote", q.id, a.by, a.on, "submitted", needs ?? "");
  return true;
}

function quoteDecide(c: Cx, a: A<"crm-quote-decide">, seat: Seat):
  boolean {
  const q = c.w.quotes.find((x) => x.id === a.id);
  if (q === undefined || q.state !== "waiting" || !mayManage(c.acc) ||
    q.by === a.by) return false;
  const ok = signOffCheck({ needs: q.needs, maker: q.submittedBy ?? q.by,
    signer: a.by, signerRole: c.acc, signerIsGm: seat.role === "gm" }).ok;
  // The one rule for every decline: no valid reason, no decline.
  if (!ok || (a.verdict === "decline" && !isDeclineReason(a.reason))) {
    return false;
  }
  const sign = a.verdict === "sign-off";
  c.d.quotes = put(c.d.quotes, { ...q, state: sign ? "signed-off"
    : "declined", decidedBy: a.by, decidedOn: a.on,
    decideReason: a.verdict === "decline" ? cleanReason(a.reason) : "" });
  event(c.d, "quote", q.id, a.by, a.on, sign ? "signed-off" : "declined",
    q.ref);
  return true;
}

function quoteTakeback(c: Cx, a: A<"crm-quote-takeback">): boolean {
  const q = quoteBy(c, a.id, a);
  const open = q !== undefined && (q.state === "waiting" ||
    (q.state === "signed-off" && q.decidedBy === null));
  if (q === undefined || !open) return false;
  c.d.quotes = put(c.d.quotes, { ...q, state: "draft", needs: null,
    submittedBy: null, decidedBy: null, decidedOn: null,
    decideReason: "" });
  event(c.d, "quote", q.id, a.by, a.on, "taken-back", q.ref);
  return true;
}

function quoteSend(c: Cx, a: A<"crm-quote-send">): boolean {
  const q = quoteBy(c, a.id, a);
  if (q === undefined || q.state !== "signed-off" ||
    q.current.validUntil < a.on) return false;
  const have = attachmentsOf(c.w, "quote", q.id).map((x) => x.kind);
  if (!c.tpl.quote.sendRequires.every((k) => have.includes(k))) {
    return false;
  }
  c.d.quotes = put(c.d.quotes, { ...q, state: "sent", sentOn: a.on,
    answeredOn: null, nudges: [] });
  event(c.d, "quote", q.id, a.by, a.on, "sent", q.ref);
  return true;
}

function quoteAnswer(c: Cx, a: A<"crm-quote-answer">): boolean {
  const q = quoteBy(c, a.id, a);
  if (q === undefined || q.state !== "sent") return false;
  c.d.quotes = put(c.d.quotes, { ...q, answeredOn: a.on,
    state: a.verdict });
  event(c.d, "quote", q.id, a.by, a.on, a.verdict, q.ref);
  return true;
}

const REVISABLE = ["signed-off", "declined", "sent", "rejected", "expired"];

function quoteRevise(c: Cx, a: A<"crm-quote-revise">): boolean {
  const q = quoteBy(c, a.id, a);
  if (q === undefined || !REVISABLE.includes(q.state)) return false;
  const cur = q.current;
  c.d.quotes = put(c.d.quotes, { ...q, state: "draft", needs: null,
    submittedBy: null, decidedBy: null, decidedOn: null, decideReason: "",
    sentOn: null, answeredOn: null, nudges: [],
    history: [...q.history, cur],
    current: { ...cur, n: cur.n + 1, by: a.by, on: a.on,
      validUntil: quoteValidUntil(a.on, c.tpl.quote.validityDays) } });
  event(c.d, "quote", q.id, a.by, a.on, "revised", String(cur.n + 1));
  return true;
}

function quoteConvert(c: Cx, a: A<"crm-quote-convert">): boolean {
  const q = quoteBy(c, a.id, a);
  if (q === undefined || q.state !== "accepted") return false;
  const opp = c.w.opps.find((x) => x.id === q.oppId);
  const co = companyOf(c.w, q.companyId ?? opp?.companyId ?? null);
  const total = quoteTotal(q, c.tpl).total;
  const out = convertQuote({ quoteId: q.id, ref: q.ref,
    companyId: co?.id ?? null, knownCustomerId: co?.customerId ?? null,
    name: co?.name ?? opp?.name ?? q.ref, trn: co?.trn ?? "",
    lines: q.current.lines.map((l) => ({ description: l.description,
      qtyMilli: l.qtyMilli, unit: l.unit, discountBp: l.discountBp })),
    vatPercent: c.tpl.quote.vatPercent, total,
    ids: { customer: peek(c.d, "customer"), draft: peek(c.d, "draft") },
    by: a.by, on: a.on }, salesPort());
  const d = c.d;
  if (out.customer !== null) {
    mk(d, "customer");
    d.customers = [...d.customers, out.customer];
  }
  if (out.draft !== null) {
    mk(d, "draft");
    d.invoiceDrafts = [...d.invoiceDrafts, out.draft];
  }
  if (co !== undefined && co.customerId === null) {
    d.companies = put(d.companies, { ...co, customerId: out.customerId });
  }
  d.quotes = put(d.quotes, { ...q, state: "converted",
    customerId: out.customerId, invoiceDraftId: out.invoiceDraftId });
  event(d, "quote", q.id, a.by, a.on, "converted", q.ref);
  return true;
}

function nudgeSend(c: Cx, a: A<"crm-nudge-send">): boolean {
  const q = quoteBy(c, a.quoteId, a);
  if (q === undefined || !c.tpl.nudge.enabled ||
    !nudgeSchedule(q, c.tpl.nudge, a.on).due) return false;
  const d = c.d;
  const who = contactOf(c.w, q.contactId)?.name ?? "the contact";
  const type = c.tpl.activityTypes.find((x) => x.kind === "task") ??
    c.tpl.activityTypes[0]!;
  d.quotes = put(d.quotes, { ...q, nudges: [...q.nudges, a.on] });
  d.activities = put(d.activities, { id: mk(d, "activity"),
    type: type.id, kind: "task", recordKind: "quote", recordId: q.id,
    subject: `Follow up quotation ${q.ref}`, note: "", owner: q.by,
    due: a.on, doneOn: null, doneBy: null, by: a.by, on: a.on,
    origin: "nudge" });
  d.messages = [...d.messages, { id: mk(d, "message"), quoteId: q.id,
    contactId: q.contactId, by: a.by, on: a.on,
    text: `Demo channel: follow-up ${q.nudges.length + 1} on quotation ` +
      `${q.ref} for ${who}. Nothing was sent to anyone.` }];
  event(d, "quote", q.id, a.by, a.on, "nudged", a.on);
  return true;
}

/* ---- renewals ----------------------------------------------------------- */

function renewalStart(c: Cx, a: A<"crm-renewal-start">): boolean {
  const r: CrmRenewal | undefined = c.w.renewals.find((x) => x.id === a.id);
  const base = r === undefined ? undefined :
    c.w.opps.find((x) => x.id === r.oppId);
  if (r === undefined || base === undefined || r.state !== "open" ||
    r.renewalOppId !== null || !mayEdit(c.acc, a.by, r.owner)) return false;
  const d = c.d;
  const id = mk(d, "opp");
  const stage = c.tpl.renewal.renewalStage !== "" ? c.tpl.renewal
    .renewalStage : firstOpen(c.tpl);
  d.opps = put(d.opps, { ...base, id, name: `${base.name} (renewal)`,
    stage, leadId: null, owner: r.owner, on: a.on, closeBy: r.dueOn,
    lostReason: "", closedOn: null, renewsOppId: base.id });
  d.renewals = put(d.renewals, { ...r, renewalOppId: id });
  event(d, "renewal", r.id, a.by, a.on, "renewal-started", id);
  event(d, "opportunity", id, a.by, a.on, "created", stage);
  return true;
}

function renewalClose(c: Cx, a: A<"crm-renewal-close">): boolean {
  const r = c.w.renewals.find((x) => x.id === a.id);
  if (r === undefined || r.state !== "open" ||
    !mayEdit(c.acc, a.by, r.owner)) return false;
  c.d.renewals = put(c.d.renewals, { ...r, state: a.verdict });
  event(c.d, "renewal", r.id, a.by, a.on, a.verdict === "renewed"
    ? "renewed" : "renewal-lost", r.dueOn);
  return true;
}

/* ---- the reducer --------------------------------------------------------- */

function run(c: Cx, a: CrmAction, seat: Seat): boolean {
  switch (a.type) {
    case "crm-template-set": return tplSet(c, a);
    case "crm-template-edit": return tplEdit(c, a);
    case "crm-template-add": return tplAdd(c, a);
    case "crm-company-save": return companySave(c, a);
    case "crm-contact-save": return contactSave(c, a);
    case "crm-lead-save": return leadSave(c, a);
    case "crm-lead-state": return leadState(c, a);
    case "crm-lead-convert": return leadConvert(c, a);
    case "crm-opp-save": return oppSave(c, a);
    case "crm-opp-move": return oppMove(c, a);
    case "crm-activity-add": return activityAdd(c, a);
    case "crm-activity-done": return activityDone(c, a);
    case "crm-activity-reopen": return activityDone(c, a);
    case "crm-attach": return attach(c, a);
    case "crm-detach": return detach(c, a);
    case "crm-note": return note(c, a);
    case "crm-quote-save": return quoteSave(c, a);
    case "crm-quote-submit": return quoteSubmit(c, a);
    case "crm-quote-decide": return quoteDecide(c, a, seat);
    case "crm-quote-takeback": return quoteTakeback(c, a);
    case "crm-quote-send": return quoteSend(c, a);
    case "crm-quote-answer": return quoteAnswer(c, a);
    case "crm-quote-revise": return quoteRevise(c, a);
    case "crm-quote-convert": return quoteConvert(c, a);
    case "crm-nudge-send": return nudgeSend(c, a);
    case "crm-renewal-start": return renewalStart(c, a);
    case "crm-renewal-close": return renewalClose(c, a);
  }
}

/**
 * Every write checks the seat first (a manager or a rep; read and none
 * are refused) and then the rules of the action. A refused action
 * returns the same state object. Money is whole fils; ids come from the
 * counters; each action on a record appends a dated line to its
 * timeline. The reducer never reads a clock: `on` is the demo's day.
 */
export function reduceCrm<S extends CrmHost>(s: S, a: CrmAction): S {
  const seat = seatOfState(s);
  const acc = crmAccess(seat);
  if (!mayWork(acc) || a.by === "" || !isDay(a.on)) return s;
  const p = s.crm;
  const c: Cx = { d: { ...p, next: { ...p.next } }, w: world(p),
    tpl: resolveTemplate(p), acc };
  return run(c, a, seat) ? { ...s, crm: c.d } : s;
}
