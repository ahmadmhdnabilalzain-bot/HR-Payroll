import type { DemoState } from "../demo/state";
import { mayEdit, mayManage, mayWork, mktAccess, seatOfState,
  type MktAccess, type Seat } from "./access";
import type { MktAction } from "./actions";
import { MKT_TYPES } from "./actions";
import { adapterOf } from "./adapters";
import { attribute, eventCounts, audienceOf, buildUtm, consentOf, ownPeople,
  planSend, regStateFor, simulateDeliveries, simulatePost, addressOk,
} from "./calc";
import { CHANNELS, CONTENT_STATES, EVENT_KINDS, PLATFORMS, SEGMENT_BASES,
  type MktCampaign, type MktEvent, type MktState, type World } from "./model";
import { crmOn, crmPeople } from "./ports";
import { clean, emailKey, emailOk, isDay, isFils, isTime, mk,
  phoneKey, phoneOk, put, slug } from "./util";
import { world } from "./world";

export { MKT_TYPES };
export const MKT_ACTIONS: readonly string[] = MKT_TYPES;

type A<T extends MktAction["type"]> = Extract<MktAction, { type: T }>;
interface Cx { d: MktState; w: World; acc: MktAccess; s: DemoState }

/** What the reducer reads from the whole state. */
export interface MktHost {
  marketing: MktState; role: Seat["role"];
  seatGrants: Seat["grants"]; readOnly: boolean;
}

const LEAD_STATES = ["", "new", "working", "qualified", "disqualified",
  "converted"];

function history(c: Cx, kind: string, id: string, by: string, on: string,
  what: string, text = ""): void {
  c.d.history = [...c.d.history, { id: mk(c.d, "history"),
    recordKind: kind, recordId: id, on, by, kind: what,
    text: clean(text, 300) }];
}

const campaignOf = (c: Cx, id: string): MktCampaign | undefined =>
  c.w.campaigns.find((x) => x.id === id);

/** Why a campaign cannot go for sign-off yet: codes the screen words. */
export function campaignProblems(c: MktCampaign, w: World): string[] {
  const out: string[] = [];
  if (c.name === "") out.push("name");
  if (c.channel === "social") {
    if (c.platform === "") out.push("platform");
  } else {
    if (c.segmentId === "" ||
      !w.segments.some((x) => x.id === c.segmentId)) out.push("audience");
    if (c.channel === "email" && c.subject === "") out.push("subject");
  }
  if (c.body === "") out.push("body");
  if (c.utmCampaign === "") out.push("utm");
  return out;
}

// ---- templates, segments, people, consent ---------------------------------

function templateSave(c: Cx, a: A<"mkt-template-save">): boolean {
  const i = a.template;
  const base = c.w.templates.find((x) => x.id === i.id);
  if (i.id !== "" && base === undefined) return false;
  const name = clean(i.name, 120);
  const body = clean(i.body, 4000);
  if (name === "" || body === "" || !CHANNELS.includes(i.channel)) {
    return false;
  }
  const id = base?.id ?? mk(c.d, "template");
  c.d.templates = put(c.d.templates, { id, name,
    nameAr: clean(i.nameAr, 120), channel: i.channel,
    subject: clean(i.subject, 160), body, bodyAr: clean(i.bodyAr, 4000),
    owner: base?.owner ?? a.by, on: base?.on ?? a.on });
  history(c, "template", id, a.by, a.on, base === undefined ? "created"
    : "edited", name);
  return true;
}

function segmentSave(c: Cx, a: A<"mkt-segment-save">): boolean {
  const i = a.segment;
  const base = c.w.segments.find((x) => x.id === i.id);
  if (i.id !== "" && base === undefined) return false;
  const name = clean(i.name, 120);
  if (name === "" || !SEGMENT_BASES.includes(i.base) ||
    !LEAD_STATES.includes(i.leadState)) return false;
  const id = base?.id ?? mk(c.d, "segment");
  c.d.segments = put(c.d.segments, { id, name,
    nameAr: clean(i.nameAr, 120), base: i.base,
    leadState: i.base === "crm-leads" ? i.leadState : "",
    source: i.base === "crm-leads" ? slug(i.source) : "",
    needEmail: i.needEmail === true, needPhone: i.needPhone === true,
    owner: base?.owner ?? a.by, on: base?.on ?? a.on });
  history(c, "segment", id, a.by, a.on, base === undefined ? "created"
    : "edited", name);
  return true;
}

function addConsent(c: Cx, key: string, channel: "email" | "message",
  status: "recorded" | "opted-out", via: "form" | "event" | "manual" |
  "opt-out", ref: string, by: string, on: string): void {
  if (key === "") return;
  if (consentOf(c.w.consents, key, channel) === status) return;
  const line = { id: mk(c.d, "consent"), key, channel, status, via, ref,
    by, on };
  c.d.consents = [...c.d.consents, line];
  c.w = { ...c.w, consents: [...c.w.consents, line] };
}

function keepPerson(c: Cx, p: { name: string; email: string;
  phone: string; company: string }, origin: "form" | "event" | "manual",
  by: string, on: string): string {
  const key = emailKey(p.email);
  const known = key === "" ? undefined : c.w.people.find((x) =>
    emailKey(x.email) === key);
  if (known !== undefined) return known.id;
  const id = mk(c.d, "person");
  const row = { id, name: p.name, email: p.email, phone: p.phone,
    company: p.company, origin, owner: by, on };
  c.d.people = [...c.d.people, row];
  c.w = { ...c.w, people: [...c.w.people, row] };
  return id;
}

function personAdd(c: Cx, a: A<"mkt-person-add">): boolean {
  const i = a.person;
  const name = clean(i.name, 120);
  const email = clean(i.email, 120);
  const phone = clean(i.phone, 30);
  if (name === "" || (email === "" && phone === "") || !emailOk(email) ||
    !phoneOk(phone)) return false;
  if (email !== "" && c.w.people.some((x) =>
    emailKey(x.email) === emailKey(email))) return false;
  const id = keepPerson(c, { name, email, phone,
    company: clean(i.company, 120) }, "manual", a.by, a.on);
  if (i.consentEmail && email !== "") {
    addConsent(c, emailKey(email), "email", "recorded", "manual", id,
      a.by, a.on);
  }
  if (i.consentMessage && phone !== "") {
    addConsent(c, phoneKey(phone), "message", "recorded", "manual", id,
      a.by, a.on);
  }
  history(c, "person", id, a.by, a.on, "created", id);
  return true;
}

function consentSet(c: Cx, a: A<"mkt-consent-set">): boolean {
  const raw = clean(a.key, 120);
  const key = a.channel === "message" ? phoneKey(raw) : emailKey(raw);
  if (key === "" || (a.channel !== "email" && a.channel !== "message") ||
    (a.status !== "recorded" && a.status !== "opted-out")) return false;
  const now = consentOf(c.w.consents, key, a.channel);
  if (now === a.status) return false;
  // Only a manager may bring back someone who opted out.
  if (now === "opted-out" && !mayManage(c.acc)) return false;
  addConsent(c, key, a.channel, a.status, a.status === "opted-out"
    ? "opt-out" : "manual", "", a.by, a.on);
  history(c, "consent", "register", a.by, a.on, a.status, a.channel);
  return true;
}

// ---- campaigns ----

function campaignSave(c: Cx, a: A<"mkt-campaign-save">): boolean {
  const i = a.campaign;
  const base = c.w.campaigns.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined || base.state !== "draft" ||
    !mayEdit(c.acc, a.by, base.owner))) return false;
  const name = clean(i.name, 160);
  if (name === "" || !CHANNELS.includes(i.channel)) return false;
  if (i.platform !== "" && !PLATFORMS.includes(i.platform)) return false;
  const landing = clean(i.landing, 200);
  if (landing !== "" && !addressOk(landing)) return false;
  if (i.segmentId !== "" && !c.w.segments.some((x) =>
    x.id === i.segmentId)) return false;
  if (i.templateId !== "" && !c.w.templates.some((x) =>
    x.id === i.templateId)) return false;
  if (i.formId !== "" && !c.w.forms.some((x) => x.id === i.formId)) {
    return false;
  }
  const utm = slug(i.utmCampaign);
  if (utm !== "" && c.w.campaigns.some((x) => x.utmCampaign === utm &&
    x.id !== i.id && x.state !== "cancelled")) return false;
  const id = base?.id ?? mk(c.d, "campaign");
  const social = i.channel === "social";
  c.d.campaigns = put(c.d.campaigns, { id, name,
    nameAr: clean(i.nameAr, 160), channel: i.channel,
    platform: social ? i.platform : "",
    subject: i.channel === "email" ? clean(i.subject, 160) : "",
    body: clean(i.body, 4000), bodyAr: clean(i.bodyAr, 4000),
    templateId: i.templateId, segmentId: social ? "" : i.segmentId,
    formId: i.formId, utmSource: slug(i.utmSource),
    utmMedium: slug(i.utmMedium), utmCampaign: slug(i.utmCampaign),
    landing, scheduledOn: "", state: "draft",
    owner: base?.owner ?? a.by, on: base?.on ?? a.on,
    note: clean(i.note, 2000), decidedBy: "", decidedOn: "",
    declineNote: "", sentOn: "" });
  history(c, "campaign", id, a.by, a.on, base === undefined ? "created"
    : "edited", name);
  return true;
}

function campaignStep(c: Cx, a: { id: string; by: string; on: string },
  from: MktCampaign["state"][], to: MktCampaign["state"],
  kind: string, who: "owner" | "manager" | "other", patch:
  Partial<MktCampaign> = {}, text = ""): MktCampaign | null {
  const x = campaignOf(c, a.id);
  if (x === undefined || !from.includes(x.state)) return null;
  if (who === "owner" && !mayEdit(c.acc, a.by, x.owner)) return null;
  if (who === "manager" && (!mayManage(c.acc) || x.owner === a.by ||
    c.w.history.some((h) => h.recordKind === "campaign" &&
      h.recordId === x.id && h.by === a.by && (h.kind === "created" ||
      h.kind === "edited" || h.kind === "submitted")))) {
    return null;
  }
  if (who === "other" && !mayWork(c.acc)) return null;
  const row = { ...x, state: to, ...patch };
  c.d.campaigns = put(c.d.campaigns, row);
  c.w = { ...c.w, campaigns: put(c.w.campaigns, row) };
  history(c, "campaign", x.id, a.by, a.on, kind, text);
  return row;
}

function runSend(c: Cx, x: MktCampaign, by: string, on: string): void {
  if (x.channel === "social") {
    const r = simulatePost(x);
    const post = { id: mk(c.d, "post"), campaignId: x.id,
      platform: x.platform === "" ? "linkedin" : x.platform, on, ...r };
    c.d.posts = [...c.d.posts, post];
    c.w = { ...c.w, posts: [...c.w.posts, post] };
  } else {
    const seg = c.w.segments.find((y) => y.id === x.segmentId);
    const people = seg === undefined ? [] : audienceOf(seg,
      crmPeople(c.s), ownPeople(c.w));
    const rows = planSend(people, x.channel, c.w.consents);
    const ds = simulateDeliveries(x, rows, on, () => mk(c.d, "delivery"));
    c.d.deliveries = [...c.d.deliveries, ...ds];
    c.w = { ...c.w, deliveries: [...c.w.deliveries, ...ds] };
  }
  const row = { ...x, state: "sent" as const, sentOn: on };
  c.d.campaigns = put(c.d.campaigns, row);
  c.w = { ...c.w, campaigns: put(c.w.campaigns, row) };
  history(c, "campaign", x.id, by, on, "sent");
}

function campaignSend(c: Cx, a: A<"mkt-campaign-send">): boolean {
  const x = campaignOf(c, a.id);
  if (x === undefined || !mayWork(c.acc) ||
    (x.state !== "signed-off" && x.state !== "scheduled")) return false;
  runSend(c, x, a.by, a.on);
  return true;
}

function runDue(c: Cx, a: A<"mkt-run-due">): boolean {
  if (!mayManage(c.acc)) return false;
  const due = c.w.campaigns.filter((x) => x.state === "scheduled" &&
    x.scheduledOn !== "" && x.scheduledOn <= a.on);
  for (const x of due) runSend(c, x, a.by, a.on);
  return due.length > 0;
}

// ---- spend, links, forms, events, content, connections ----------------------

function spendAdd(c: Cx, a: A<"mkt-spend-add">): boolean {
  if (!mayWork(c.acc) || !isFils(a.amount) || a.amount === 0 ||
    !isDay(a.spentOn) || campaignOf(c, a.campaignId) === undefined) {
    return false;
  }
  const row = { id: mk(c.d, "spend"), campaignId: a.campaignId,
    on: a.spentOn, amount: a.amount, note: clean(a.note, 200), by: a.by };
  c.d.spends = [...c.d.spends, row];
  history(c, "campaign", a.campaignId, a.by, a.on, "spend", row.note);
  return true;
}

function spendRemove(c: Cx, a: A<"mkt-spend-remove">): boolean {
  const x = c.w.spends.find((y) => y.id === a.id);
  if (x === undefined || !mayManage(c.acc)) return false;
  c.d.spends = put(c.d.spends, { ...x, removed: true });
  history(c, "campaign", x.campaignId, a.by, a.on, "spend-removed",
    x.note);
  return true;
}

function linkSave(c: Cx, a: A<"mkt-link-save">): boolean {
  const i = a.link;
  const base = c.w.links.find((x) => x.id === i.id);
  if (!mayWork(c.acc) || (i.id !== "" && (base === undefined ||
    !mayEdit(c.acc, a.by, base.owner)))) return false;
  if (i.campaignId !== "" && campaignOf(c, i.campaignId) === undefined) {
    return false;
  }
  const label = clean(i.label, 120);
  const url = buildUtm(i);
  if (label === "" || url === null) return false;
  const id = base?.id ?? mk(c.d, "link");
  c.d.links = put(c.d.links, { id, campaignId: i.campaignId, label,
    base: i.base.trim(), source: slug(i.source), medium: slug(i.medium),
    campaign: slug(i.campaign), term: slug(i.term),
    content: slug(i.content), url, clicks: base?.clicks ?? 0,
    owner: base?.owner ?? a.by, on: base?.on ?? a.on });
  history(c, "link", id, a.by, a.on, base === undefined ? "created"
    : "edited", label);
  return true;
}

function linkClick(c: Cx, a: A<"mkt-link-click">): boolean {
  const x = c.w.links.find((y) => y.id === a.id);
  if (x === undefined || !mayWork(c.acc)) return false;
  c.d.links = put(c.d.links, { ...x, clicks: x.clicks + 1 });
  return true;
}

function formSave(c: Cx, a: A<"mkt-form-save">): boolean {
  const i = a.form;
  const base = c.w.forms.find((x) => x.id === i.id);
  if (i.id !== "" && (base === undefined ||
    !mayEdit(c.acc, a.by, base.owner))) return false;
  const name = clean(i.name, 120);
  const consentText = clean(i.consentText, 400);
  if (name === "" || consentText === "") return false;
  if (i.campaignId !== "" && campaignOf(c, i.campaignId) === undefined) {
    return false;
  }
  if (i.eventId !== "" && !c.w.events.some((x) => x.id === i.eventId)) {
    return false;
  }
  const id = base?.id ?? mk(c.d, "form");
  c.d.forms = put(c.d.forms, { id, name, nameAr: clean(i.nameAr, 120),
    campaignId: i.campaignId, eventId: i.eventId,
    askPhone: i.askPhone === true, askCompany: i.askCompany === true,
    askMessage: i.askMessage === true, consentText,
    consentTextAr: clean(i.consentTextAr, 400),
    state: base?.state ?? "live", owner: base?.owner ?? a.by,
    on: base?.on ?? a.on });
  history(c, "form", id, a.by, a.on, base === undefined ? "created"
    : "edited", name);
  return true;
}

function formState(c: Cx, a: A<"mkt-form-state">): boolean {
  const x = c.w.forms.find((y) => y.id === a.id);
  if (x === undefined || !mayManage(c.acc) || x.state === a.state ||
    (a.state !== "live" && a.state !== "paused")) return false;
  c.d.forms = put(c.d.forms, { ...x, state: a.state });
  history(c, "form", x.id, a.by, a.on, a.state);
  return true;
}

/** The captured details and the consent they carry, one place. */
function capture(c: Cx, p: { name: string; email: string; phone: string;
  company: string; consent: boolean }, origin: "form" | "event",
by: string, on: string, ref: string): void {
  if (!p.consent) return;
  const id = keepPerson(c, p, origin, by, on);
  // A form can never undo an opt-out: only a manager's own entry can.
  if (p.email !== "" && consentOf(c.w.consents, emailKey(p.email),
    "email") !== "opted-out") {
    addConsent(c, emailKey(p.email), "email", "recorded", origin, ref ||
      id, by, on);
  }
  if (p.phone !== "" && consentOf(c.w.consents, phoneKey(p.phone),
    "message") !== "opted-out") {
    addConsent(c, phoneKey(p.phone), "message", "recorded", origin,
      ref || id, by, on);
  }
}

function formSubmit(c: Cx, a: A<"mkt-form-submit">): boolean {
  const i = a.submission;
  const form = c.w.forms.find((x) => x.id === i.formId);
  if (form === undefined || form.state !== "live" || !mayWork(c.acc)) {
    return false;
  }
  const name = clean(i.name, 120);
  const email = clean(i.email, 120);
  const phone = clean(i.phone, 30);
  const kept = form.askPhone ? phone : "";
  if (name === "" || (emailKey(email) === "" && phoneKey(kept) === "") ||
    !emailOk(email) || !phoneOk(phone)) return false;
  const utm = slug(i.utmCampaign);
  const id = mk(c.d, "submission");
  const company = form.askCompany ? clean(i.company, 120) : "";
  c.d.submissions = [...c.d.submissions, { id, formId: form.id,
    campaignId: attribute(c.w, utm, form.id), name, email,
    phone: form.askPhone ? phone : "", company,
    message: form.askMessage ? clean(i.message, 1000) : "",
    consent: i.consent === true, utmSource: slug(i.utmSource),
    utmMedium: slug(i.utmMedium), utmCampaign: utm,
    crm: crmOn() ? "pending" : "own", leadId: "", by: a.by, on: a.on }];
  capture(c, { name, email, phone: form.askPhone ? phone : "", company,
    consent: i.consent === true }, "form", a.by, a.on, id);
  history(c, "form", form.id, a.by, a.on, "submitted", id);
  return true;
}

function eventSave(c: Cx, a: A<"mkt-event-save">): boolean {
  const i = a.event;
  const base = c.w.events.find((x) => x.id === i.id);
  if (!mayWork(c.acc) || (i.id !== "" && (base === undefined ||
    base.state === "held" || !mayEdit(c.acc, a.by, base.owner)))) {
    return false;
  }
  const title = clean(i.title, 160);
  if (title === "" || !EVENT_KINDS.includes(i.kind) || !isDay(i.date) ||
    !isTime(i.time) || !Number.isInteger(i.minutes) || i.minutes < 5 ||
    i.minutes > 1440 || !Number.isInteger(i.capacity) ||
    i.capacity < 1 || i.capacity > 10000) return false;
  if (i.campaignId !== "" && campaignOf(c, i.campaignId) === undefined) {
    return false;
  }
  const id = base?.id ?? mk(c.d, "event");
  c.d.events = put(c.d.events, { id, title, titleAr: clean(i.titleAr, 160),
    kind: i.kind, date: i.date, time: i.time, minutes: i.minutes,
    place: clean(i.place, 200), capacity: i.capacity,
    campaignId: i.campaignId, state: base?.state ?? "draft",
    note: clean(i.note, 2000), owner: base?.owner ?? a.by,
    on: base?.on ?? a.on });
  history(c, "event", id, a.by, a.on, base === undefined ? "created"
    : "edited", title);
  const saved = c.d.events.find((x) => x.id === id);
  if (saved !== undefined) {
    c.w = { ...c.w, events: put(c.w.events, saved) };
    promote(c, saved);
  }
  return true;
}

const EVENT_MOVES: Record<string, string[]> = {
  draft: ["open", "cancelled"], open: ["closed", "held", "cancelled"],
  closed: ["open", "held", "cancelled"], held: [], cancelled: [] };

function eventState(c: Cx, a: A<"mkt-event-state">): boolean {
  const x = c.w.events.find((y) => y.id === a.id);
  if (x === undefined || !mayWork(c.acc) ||
    !(EVENT_MOVES[x.state] ?? []).includes(a.state)) return false;
  if (a.state === "held" && a.on < x.date) return false;
  c.d.events = put(c.d.events, { ...x, state: a.state });
  history(c, "event", x.id, a.by, a.on, a.state);
  return true;
}

function register(c: Cx, a: A<"mkt-register">): boolean {
  const i = a.registration;
  const ev = c.w.events.find((x) => x.id === i.eventId);
  if (ev === undefined || ev.state !== "open" || !mayWork(c.acc) ||
    a.on > ev.date) {
    return false;
  }
  const name = clean(i.name, 120);
  const email = clean(i.email, 120);
  const phone = clean(i.phone, 30);
  if (name === "" || emailKey(email) === "" || !emailOk(email) ||
    !phoneOk(phone)) {
    return false;
  }
  if (c.w.registrations.some((r) => r.eventId === ev.id &&
    r.state !== "cancelled" && emailKey(r.email) === emailKey(email))) {
    return false;
  }
  const id = mk(c.d, "registration");
  const company = clean(i.company, 120);
  c.d.registrations = [...c.d.registrations, { id, eventId: ev.id, name,
    email, phone, company, consent: i.consent === true,
    state: regStateFor(ev, c.w.registrations), utmCampaign:
    slug(i.utmCampaign), crm: crmOn() ? "pending" : "own", leadId: "",
    by: a.by, on: a.on }];
  capture(c, { name, email, phone, company, consent: i.consent === true },
    "event", a.by, a.on, id);
  history(c, "event", ev.id, a.by, a.on, "registered", id);
  return true;
}

/** Move people up from the waiting list while seats are left. */
function promote(c: Cx, ev: MktEvent): void {
  for (;;) {
    const next = c.w.registrations.find((x) => x.eventId === ev.id &&
      x.state === "waitlist");
    if (next === undefined || eventCounts(ev, c.w.registrations)
      .seatsLeft <= 0) return;
    const row = { ...next, state: "registered" as const };
    c.d.registrations = put(c.d.registrations, row);
    c.w = { ...c.w, registrations: put(c.w.registrations, row) };
  }
}

function registerState(c: Cx, a: A<"mkt-register-state">): boolean {
  const r = c.w.registrations.find((x) => x.id === a.id);
  const ev = r === undefined ? undefined
    : c.w.events.find((x) => x.id === r.eventId);
  if (r === undefined || ev === undefined || !mayWork(c.acc) ||
    r.state === a.state) return false;
  const after = a.state === "attended" || a.state === "no-show";
  if (!after && a.state !== "cancelled") return false;
  if (r.state === "cancelled" || r.state === "waitlist" && after) {
    return false;
  }
  if (after !== (ev.state === "held")) return false;
  c.d.registrations = put(c.d.registrations, { ...r, state: a.state });
  c.w = { ...c.w, registrations: put(c.w.registrations,
    { ...r, state: a.state }) };
  // A freed seat goes to the first person waiting.
  if (a.state === "cancelled" && r.state === "registered") {
    promote(c, ev);
  }
  history(c, "event", ev.id, a.by, a.on, `reg-${a.state}`, r.id);
  return true;
}

function contentSave(c: Cx, a: A<"mkt-content-save">): boolean {
  const i = a.content;
  const base = c.w.content.find((x) => x.id === i.id);
  if (!mayWork(c.acc) || (i.id !== "" && (base === undefined ||
    !mayEdit(c.acc, a.by, base.owner)))) return false;
  const title = clean(i.title, 160);
  if (title === "" || !CHANNELS.includes(i.channel) || !isDay(i.date) ||
    (i.platform !== "" && !PLATFORMS.includes(i.platform))) return false;
  if (i.campaignId !== "" && campaignOf(c, i.campaignId) === undefined) {
    return false;
  }
  const id = base?.id ?? mk(c.d, "content");
  c.d.content = put(c.d.content, { id, title,
    titleAr: clean(i.titleAr, 160), channel: i.channel,
    platform: i.channel === "social" ? i.platform : "", date: i.date,
    state: base?.state ?? "idea", campaignId: i.campaignId,
    owner: base?.owner ?? a.by, note: clean(i.note, 1000),
    on: base?.on ?? a.on });
  history(c, "content", id, a.by, a.on, base === undefined ? "created"
    : "edited", title);
  return true;
}

function contentState(c: Cx, a: A<"mkt-content-state">): boolean {
  const x = c.w.content.find((y) => y.id === a.id);
  if (x === undefined || !CONTENT_STATES.includes(a.state) ||
    x.state === a.state || !mayEdit(c.acc, a.by, x.owner)) return false;
  c.d.content = put(c.d.content, { ...x, state: a.state });
  history(c, "content", x.id, a.by, a.on, a.state, x.title);
  return true;
}

function connect(c: Cx, a: A<"mkt-connect"> | A<"mkt-disconnect">):
  boolean {
  const on = a.type === "mkt-connect";
  const ad = adapterOf(a.adapterId);
  const was = c.w.connections.find((x) => x.adapterId === a.adapterId);
  if (ad === undefined || !mayManage(c.acc) ||
    (was?.active === true) === on) return false;
  const row = { adapterId: ad.id, active: on, on: a.on, by: a.by };
  c.d.connections = c.d.connections.some((x) => x.adapterId === ad.id)
    ? c.d.connections.map((x) => x.adapterId === ad.id ? row : x)
    : [...c.d.connections, row];
  history(c, "connection", ad.id, a.by, a.on, on ? "connected"
    : "disconnected", ad.label);
  return true;
}

function run(c: Cx, a: MktAction): boolean {
  switch (a.type) {
    case "mkt-template-save": return templateSave(c, a);
    case "mkt-segment-save": return mayManage(c.acc) &&
      segmentSave(c, a);
    case "mkt-person-add": return personAdd(c, a);
    case "mkt-consent-set": return consentSet(c, a);
    case "mkt-campaign-save": return campaignSave(c, a);
    case "mkt-campaign-submit": {
      const x = campaignOf(c, a.id);
      if (x === undefined || campaignProblems(x, c.w).length > 0) {
        return false;
      }
      return campaignStep(c, a, ["draft"], "waiting", "submitted",
        "owner") !== null;
    }
    case "mkt-campaign-takeback":
      return campaignStep(c, a, ["waiting"], "draft", "taken-back",
        "owner") !== null;
    case "mkt-campaign-signoff":
      return campaignStep(c, a, ["waiting"], "signed-off", "signed-off",
        "manager", { decidedBy: a.by, decidedOn: a.on,
          declineNote: "" }) !== null;
    case "mkt-campaign-decline": {
      const note = clean(a.note, 400);
      return note !== "" && campaignStep(c, a, ["waiting"], "draft",
        "declined", "manager", { decidedBy: a.by, decidedOn: a.on,
          declineNote: note }, note) !== null;
    }
    case "mkt-campaign-schedule": {
      if (!isDay(a.scheduledOn) || a.scheduledOn < a.on) {
        return false;
      }
      return campaignStep(c, a, ["signed-off", "scheduled"], "scheduled",
        "scheduled", "other", { scheduledOn: a.scheduledOn },
        a.scheduledOn) !== null;
    }
    case "mkt-campaign-send": return campaignSend(c, a);
    case "mkt-campaign-cancel":
      return campaignStep(c, a, ["draft", "waiting", "signed-off",
        "scheduled"], "cancelled", "cancelled", "owner") !== null;
    case "mkt-run-due": return runDue(c, a);
    case "mkt-spend-add": return spendAdd(c, a);
    case "mkt-spend-remove": return spendRemove(c, a);
    case "mkt-link-save": return linkSave(c, a);
    case "mkt-link-click": return linkClick(c, a);
    case "mkt-form-save": return formSave(c, a);
    case "mkt-form-state": return formState(c, a);
    case "mkt-form-submit": return formSubmit(c, a);
    case "mkt-event-save": return eventSave(c, a);
    case "mkt-event-state": return eventState(c, a);
    case "mkt-register": return register(c, a);
    case "mkt-register-state": return registerState(c, a);
    case "mkt-content-save": return contentSave(c, a);
    case "mkt-content-state": return contentState(c, a);
    case "mkt-connect": return connect(c, a);
    case "mkt-disconnect": return connect(c, a);
  }
}

/**
 * Every write checks the seat first (a manager or an exec; read and
 * none are refused) and then the rules of the action. A refused action
 * returns the same state object. Spend is typed in by a person and
 * posts nothing. The reducer never reads a clock: `on` is the demo's
 * day. A send is a SIMULATION through the demo adapter: nothing leaves
 * the browser.
 */
export function reduceMkt<S extends MktHost>(s: S, a: MktAction): S {
  const acc = mktAccess(seatOfState(s));
  if (!mayWork(acc) || a.by === "" || !isDay(a.on)) return s;
  const p = s.marketing;
  const d: MktState = { ...p, next: { ...p.next } };
  const c: Cx = { d, w: world(p), acc,
    s: s as unknown as DemoState };
  return run(c, a) ? { ...s, marketing: c.d } : s;
}
