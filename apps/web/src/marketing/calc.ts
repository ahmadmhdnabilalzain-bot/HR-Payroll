import type { AudiencePerson, LeadSnap } from "./ports";
import type {
  Channel, ConsentChannel, MktCampaign, MktConsent, MktDelivery,
  MktEvent, MktRegistration, MktSegment, MktSpend, MktSubmission, Platform,
  SkipReason, World,
} from "./model";
import { addDays, emailKey, hash, phoneKey, slug, weekday } from "./util";

/**
 * The pure rules of Marketing: consent, audiences, the send simulation,
 * UTM links, attribution, the funnel and cost per lead, the calendar.
 * No clock, no screen, no network. Money is whole fils.
 */

/** The line every simulated e-mail and message ends with. */
export const OPT_OUT_EN = "To stop these messages, reply STOP.";
export const OPT_OUT_AR = "لإيقاف هذه الرسائل أرسلوا STOP.";

const firstName = (n: string): string => n.trim().split(/\s+/)[0] ?? "";

/** Fill {first_name} and {company}; an unknown name is left as is. */
export function fillTemplate(text: string, p: { name: string;
  company: string }): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) =>
    k === "first_name" ? firstName(p.name) : k === "company" ? p.company
      : all);
}

// ---- consent ----

export type ConsentRead = "recorded" | "opted-out" | "none";

/** The key a person is known by on a channel ("" when no address). */
export const keyOf = (p: { email: string; phone: string },
  ch: ConsentChannel): string => ch === "email" ? emailKey(p.email)
  : phoneKey(p.phone);

/** The latest consent line for a key and channel wins. */
export function consentOf(list: readonly MktConsent[], key: string,
  ch: ConsentChannel): ConsentRead {
  if (key === "") return "none";
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const c = list[i]!;
    if (c.key === key && c.channel === ch) return c.status;
  }
  return "none";
}

// ---- audiences ----

/** Who a segment holds, from CRM people and Marketing's own people. */
export function audienceOf(seg: MktSegment, crm: readonly AudiencePerson[],
  own: readonly AudiencePerson[]): AudiencePerson[] {
  const pool = seg.base === "own" ? own
    : crm.filter((p) => p.origin === (seg.base === "crm-leads"
      ? "crm-lead" : "crm-contact"));
  return pool.filter((p) =>
    (seg.leadState === "" || p.leadState === seg.leadState) &&
    (seg.source === "" || p.source === seg.source) &&
    (!seg.needEmail || p.email !== "") &&
    (!seg.needPhone || p.phone !== ""));
}

/** Marketing's own people as audience people. */
export const ownPeople = (w: World): AudiencePerson[] =>
  w.people.map((p) => ({ key: emailKey(p.email) || p.id, name: p.name,
    email: p.email, phone: p.phone, company: p.company, origin: "own",
    ref: p.id, leadState: "", source: "" }));

export interface PlanRow {
  person: AudiencePerson;
  to: string;
  status: "delivered" | "skipped";
  reason: SkipReason;
}

/** Decide, person by person, who a send reaches. Nobody without an
 * address, and nobody without recorded consent, or who opted out. */
export function planSend(people: readonly AudiencePerson[],
  channel: Channel, consents: readonly MktConsent[]): PlanRow[] {
  const ch: ConsentChannel = channel === "message" ? "message" : "email";
  return people.map((person) => {
    const to = ch === "email" ? person.email.trim() : person.phone.trim();
    const key = keyOf(person, ch);
    if (to === "" || key === "") {
      return { person, to, status: "skipped", reason: "no-address" };
    }
    const c = consentOf(consents, key, ch);
    if (c === "opted-out") {
      return { person, to, status: "skipped", reason: "opted-out" };
    }
    if (c === "none") {
      return { person, to, status: "skipped", reason: "no-consent" };
    }
    return { person, to, status: "delivered", reason: "" };
  });
}

/** The simulated outcome of a plan (demo adapter: nothing is sent). The
 * same campaign and person always give the same result. */
export function simulateDeliveries(c: MktCampaign, rows: PlanRow[],
  on: string, nextId: (n: number) => string): MktDelivery[] {
  return rows.map((r, i) => {
    const delivered = r.status === "delivered";
    const h = hash(`${c.id}:${r.person.key}`);
    const opened = delivered && h % 100 < (c.channel === "message"
      ? 78 : 46);
    const clicked = opened && (h >>> 8) % 100 < 34;
    return { id: nextId(i), campaignId: c.id, key: r.person.key,
      name: r.person.name, to: r.to, status: r.status, reason: r.reason,
      opened, clicked, on };
  });
}

/** The simulated result of a social post (demo adapter). */
export function simulatePost(c: MktCampaign):
  { reach: number; engagements: number; clicks: number } {
  const h = hash(`${c.id}:post`);
  const reach = 1500 + (h % 6000);
  const engagements = Math.round(reach * (0.03 + ((h >>> 5) % 40) / 1000));
  return { reach, engagements,
    clicks: Math.round(engagements * (0.2 + ((h >>> 11) % 30) / 100)) };
}

// ---- UTM links --------------------------------------------------------------

/** A demo-safe address: https, a host with a dot, no spaces. */
export const addressOk = (u: string): boolean =>
  /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s?#]*)?$/i.test(u.trim());

export interface UtmIn {
  base: string; source: string; medium: string; campaign: string;
  term: string; content: string;
}

/** The base address with UTM parameters, or null when the address or a
 * required value (source, medium, campaign) is not usable. */
export function buildUtm(i: UtmIn): string | null {
  const base = i.base.trim();
  const [s, m, c] = [slug(i.source), slug(i.medium), slug(i.campaign)];
  if (!addressOk(base) || s === "" || m === "" || c === "") return null;
  const q = [`utm_source=${s}`, `utm_medium=${m}`, `utm_campaign=${c}`];
  const t = slug(i.term);
  const x = slug(i.content);
  if (t !== "") q.push(`utm_term=${t}`);
  if (x !== "") q.push(`utm_content=${x}`);
  return `${base}?${q.join("&")}`;
}

// ---- attribution, funnel, cost per lead ------------------------------------

/** The campaign a capture belongs to: the one its UTM campaign names,
 * else the form's own campaign, else none. */
export function attribute(w: World, utmCampaign: string, formId: string):
  string {
  const u = slug(utmCampaign);
  if (u !== "") {
    const c = w.campaigns.find((x) => x.utmCampaign === u);
    if (c !== undefined) return c.id;
  }
  return w.forms.find((f) => f.id === formId)?.campaignId ?? "";
}

export interface CampaignStats {
  campaignId: string;
  /** People the send reached, and those skipped. */
  delivered: number; skipped: number;
  opened: number; clicked: number;
  /** Social: reach and engagements. */
  reach: number; engagements: number;
  /** Captures attributed to the campaign. */
  captured: number;
  /** Of those, in CRM and qualified or converted. */
  qualified: number; converted: number;
  /** Spend entered by hand, whole fils. */
  spend: number;
  /** Cost per lead in whole fils, or null when there is no lead. */
  cpl: number | null;
}

/** Cost per lead: spend divided by leads, rounded to the fil. Null
 * (shown as "Not computed") with no lead or no spend entered. */
export const costPerLead = (spend: number, leads: number):
  number | null => leads <= 0 || spend <= 0 ? null
  : Math.round(spend / leads);

export function statsOf(w: World, campaignId: string,
  leads: Record<string, LeadSnap>): CampaignStats {
  const ds = w.deliveries.filter((d) => d.campaignId === campaignId);
  const ps = w.posts.filter((p) => p.campaignId === campaignId);
  const subs = w.submissions.filter((s) => s.campaignId === campaignId);
  const regs = w.registrations.filter((r) => {
    const e = w.events.find((x) => x.id === r.eventId);
    return e !== undefined && e.campaignId === campaignId;
  });
  const states = [...subs.map((s) => leads[s.leadId]?.state ?? ""),
    ...regs.map((r) => leads[r.leadId]?.state ?? "")];
  const spend = w.spends.filter((s) => s.campaignId === campaignId)
    .reduce((a, s) => a + s.amount, 0);
  const captured = subs.length + regs.length;
  return {
    campaignId,
    delivered: ds.filter((d) => d.status === "delivered").length,
    skipped: ds.filter((d) => d.status === "skipped").length,
    opened: ds.filter((d) => d.opened).length,
    clicked: ds.filter((d) => d.clicked).length,
    reach: ps.reduce((a, p) => a + p.reach, 0),
    engagements: ps.reduce((a, p) => a + p.engagements, 0),
    captured,
    qualified: states.filter((x) => x === "qualified" ||
      x === "converted").length,
    converted: states.filter((x) => x === "converted").length,
    spend, cpl: costPerLead(spend, captured),
  };
}

export interface Funnel {
  reached: number; opened: number; clicked: number;
  captured: number; inCrm: number; qualified: number; converted: number;
  spend: number; cpl: number | null;
}

/** The whole funnel across every campaign. */
export function funnelOf(w: World, leads: Record<string, LeadSnap>):
  Funnel {
  const all = w.campaigns.map((c) => statsOf(w, c.id, leads));
  const sum = (f: (s: CampaignStats) => number): number =>
    all.reduce((a, s) => a + f(s), 0);
  const known = (x: { crm: string; leadId: string }): boolean =>
    x.crm === "linked" && x.leadId !== "" && leads[x.leadId] !== undefined;
  const inCrm = w.submissions.filter(known).length +
    w.registrations.filter(known).length;
  const captured = sum((s) => s.captured);
  const spend = sum((s) => s.spend);
  // A post's engagements stand in for opens, so one funnel serves
  // e-mail, messages and social posts alike.
  return { reached: sum((s) => s.delivered + s.reach), opened:
    sum((s) => s.opened + s.engagements), clicked: sum((s) => s.clicked) +
    w.posts.reduce((a, p) => a + p.clicks, 0), captured, inCrm,
  qualified: sum((s) => s.qualified), converted: sum((s) => s.converted),
  spend, cpl: costPerLead(spend, captured) };
}

/** Spend by campaign (whole fils), campaigns with none left out. */
export const spendOf = (list: readonly MktSpend[], id: string): number =>
  list.filter((s) => s.campaignId === id).reduce((a, s) => a + s.amount, 0);

// ---- events ----

export interface EventCounts {
  registered: number; waitlist: number; attended: number; noShow: number;
  cancelled: number; seatsLeft: number;
}

export function eventCounts(e: MktEvent, regs: readonly MktRegistration[]):
  EventCounts {
  const mine = regs.filter((r) => r.eventId === e.id);
  const n = (s: MktRegistration["state"]): number =>
    mine.filter((r) => r.state === s).length;
  const taken = n("registered") + n("attended") + n("no-show");
  return { registered: n("registered"), waitlist: n("waitlist"),
    attended: n("attended"), noShow: n("no-show"),
    cancelled: n("cancelled"), seatsLeft: Math.max(0, e.capacity - taken) };
}

/** A new registration is registered while seats are left, else waitlist. */
export const regStateFor = (e: MktEvent, regs: readonly MktRegistration[]):
  "registered" | "waitlist" => eventCounts(e, regs).seatsLeft > 0
  ? "registered" : "waitlist";

// ---- calendar ----

export type CalKind = "campaign" | "event" | "content";
export interface CalEntry {
  id: string; kind: CalKind; date: string; title: string; titleAr: string;
  /** The page the entry opens (path parts under #/marketing). */
  rest: string[]; state: string; channel: string;
}

/** Every dated thing in one list: campaigns on the day they go (or
 * went), events on their day, content lines on theirs. */
export function calendarEntries(w: World): CalEntry[] {
  const out: CalEntry[] = [];
  for (const c of w.campaigns) {
    const date = c.sentOn !== "" ? c.sentOn : c.scheduledOn;
    if (date === "" || c.state === "cancelled") continue;
    out.push({ id: c.id, kind: "campaign", date, title: c.name,
      titleAr: c.nameAr, rest: ["campaigns", c.id], state: c.state,
      channel: c.channel });
  }
  for (const e of w.events) {
    if (e.state === "cancelled") continue;
    out.push({ id: e.id, kind: "event", date: e.date, title: e.title,
      titleAr: e.titleAr, rest: ["events", e.id], state: e.state,
      channel: e.kind });
  }
  for (const x of w.content) {
    if (x.state === "dropped") continue;
    out.push({ id: x.id, kind: "content", date: x.date, title: x.title,
      titleAr: x.titleAr, rest: ["calendar", x.id], state: x.state,
      channel: x.platform === "" ? x.channel : x.platform });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) ||
    a.id.localeCompare(b.id));
}

/** The days a month grid shows (Monday first), `null` for padding. */
export function monthGrid(ym: string): (string | null)[][] {
  const y = Number(ym.slice(0, 4));
  const m = Number(ym.slice(5, 7));
  const first = `${ym}-01`;
  const lead = weekday(first);
  const n = [31, y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0) ? 29 : 28,
    31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;
  const cells: (string | null)[] = [];
  for (let i = 0; i < lead; i += 1) cells.push(null);
  for (let d = 1; d <= n; d += 1) cells.push(addDays(first, d - 1));
  while (cells.length % 7 !== 0) cells.push(null);
  const rows: (string | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  instagram: "Instagram", facebook: "Facebook", x: "X", tiktok: "TikTok",
  snapchat: "Snapchat", youtube: "YouTube", linkedin: "LinkedIn" };

export type { MktSubmission };
