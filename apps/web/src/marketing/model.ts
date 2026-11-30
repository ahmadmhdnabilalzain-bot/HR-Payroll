/**
 * Marketing (gap 2, LEDGER 24ea): campaigns, audiences, forms, links,
 * events and a performance dashboard, all in the demo store. Plain data
 * and pure functions so the rules are tested without a screen. Money is
 * whole fils in an integer and is only ever ENTERED by a person (spend
 * per campaign): nothing here posts a journal or touches pay, so the
 * headline figures cannot move. Every outside connection (mail, message
 * service, social accounts, website analytics) is a labelled DEMO
 * adapter behind a port: no credential or token is ever asked for or
 * stored, and nothing is sent.
 */
export const CHANNELS = ["email", "message", "social"] as const;
export type Channel = (typeof CHANNELS)[number];

/** The seven platforms of LEDGER 24ea. */
export const PLATFORMS = ["instagram", "facebook", "x", "tiktok",
  "snapchat", "youtube", "linkedin"] as const;
export type Platform = (typeof PLATFORMS)[number];

/** draft, waiting (for sign-off), signed-off, scheduled, sent, cancelled. */
export const CAMPAIGN_STATES = ["draft", "waiting", "signed-off",
  "scheduled", "sent", "cancelled"] as const;
export type CampaignState = (typeof CAMPAIGN_STATES)[number];

export interface MktCampaign {
  id: string;
  name: string;
  nameAr: string;
  channel: Channel;
  /** A social post names its platform; "" for email and message. */
  platform: Platform | "";
  subject: string;
  body: string;
  bodyAr: string;
  templateId: string;
  /** The audience (a segment id); "" for a social post. */
  segmentId: string;
  /** The capture form the campaign points to, or "". */
  formId: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  /** The page the campaign's links point to (a demo address). */
  landing: string;
  scheduledOn: string;
  state: CampaignState;
  owner: string;
  on: string;
  note: string;
  decidedBy: string;
  decidedOn: string;
  declineNote: string;
  sentOn: string;
}

export interface MktTemplate {
  id: string;
  name: string;
  nameAr: string;
  channel: Channel;
  subject: string;
  body: string;
  bodyAr: string;
  owner: string;
  on: string;
}

/** Where an audience is drawn from. */
export const SEGMENT_BASES = ["crm-contacts", "crm-leads", "own"] as const;
export type SegmentBase = (typeof SEGMENT_BASES)[number];

export interface MktSegment {
  id: string;
  name: string;
  nameAr: string;
  base: SegmentBase;
  /** For crm-leads: a lead state, or "" for any. */
  leadState: string;
  /** For crm-leads: a lead source id, or "" for any. */
  source: string;
  needEmail: boolean;
  needPhone: boolean;
  owner: string;
  on: string;
}

/** A person kept by Marketing itself (from a form, an event, by hand). */
export interface MktPerson {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  origin: "form" | "event" | "manual";
  owner: string;
  on: string;
}

export type ConsentChannel = "email" | "message";
export type ConsentStatus = "recorded" | "opted-out";

/** One line of the consent register. The latest line per key and
 * channel wins. "Consent recorded" says only that a person agreed. */
export interface MktConsent {
  id: string;
  /** emailKey or phoneKey of the person. */
  key: string;
  channel: ConsentChannel;
  status: ConsentStatus;
  via: "form" | "event" | "manual" | "opt-out" | "seed";
  ref: string;
  by: string;
  on: string;
}

export type DeliveryStatus = "delivered" | "skipped";
export type SkipReason = "" | "no-address" | "no-consent" | "opted-out";

/** One simulated delivery (demo adapter: nothing was sent). */
export interface MktDelivery {
  id: string;
  campaignId: string;
  key: string;
  name: string;
  to: string;
  status: DeliveryStatus;
  reason: SkipReason;
  opened: boolean;
  clicked: boolean;
  on: string;
}

/** The simulated result of a social post (demo adapter). */
export interface MktPost {
  id: string;
  campaignId: string;
  platform: Platform;
  on: string;
  reach: number;
  engagements: number;
  clicks: number;
}

/** Spend is ENTERED by a person; it is never read or posted. */
export interface MktSpend {
  id: string;
  campaignId: string;
  on: string;
  /** Whole fils. */
  amount: number;
  note: string;
  by: string;
  /** A removed entry stays in the trail and is left out of the sums. */
  removed?: boolean;
}

export interface MktLink {
  id: string;
  campaignId: string;
  label: string;
  base: string;
  source: string;
  medium: string;
  campaign: string;
  term: string;
  content: string;
  /** The built address (base with UTM parameters). */
  url: string;
  /** Simulated clicks, counted in the demo only. */
  clicks: number;
  owner: string;
  on: string;
}

export interface MktForm {
  id: string;
  name: string;
  nameAr: string;
  campaignId: string;
  eventId: string;
  askPhone: boolean;
  askCompany: boolean;
  askMessage: boolean;
  consentText: string;
  consentTextAr: string;
  state: "live" | "paused";
  owner: string;
  on: string;
}

/** Whether the lead reached CRM: pending (the wiring will make it),
 * linked (a CRM lead id), own (CRM is not in this copy; kept here). */
export type CrmLink = "pending" | "linked" | "own";

export interface MktSubmission {
  id: string;
  formId: string;
  campaignId: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  consent: boolean;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  crm: CrmLink;
  leadId: string;
  by: string;
  on: string;
}

export const EVENT_KINDS = ["event", "webinar"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export const EVENT_STATES = ["draft", "open", "closed", "held",
  "cancelled"] as const;
export type EventState = (typeof EVENT_STATES)[number];

export interface MktEvent {
  id: string;
  title: string;
  titleAr: string;
  kind: EventKind;
  /** The day, and the start time HH:MM. */
  date: string;
  time: string;
  minutes: number;
  /** A venue for an event; for a webinar the client's own tool is
   * named in words, never a live link made here. */
  place: string;
  capacity: number;
  campaignId: string;
  state: EventState;
  note: string;
  owner: string;
  on: string;
}

export type RegState = "registered" | "waitlist" | "cancelled" |
  "attended" | "no-show";

export interface MktRegistration {
  id: string;
  eventId: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  consent: boolean;
  state: RegState;
  utmCampaign: string;
  crm: CrmLink;
  leadId: string;
  by: string;
  on: string;
}

export const CONTENT_STATES = ["idea", "drafting", "ready", "posted",
  "dropped"] as const;
export type ContentState = (typeof CONTENT_STATES)[number];

/** A line of the content calendar kept by hand. */
export interface MktContent {
  id: string;
  title: string;
  titleAr: string;
  channel: Channel;
  platform: Platform | "";
  date: string;
  state: ContentState;
  campaignId: string;
  owner: string;
  note: string;
  on: string;
}

/** A demo connection of an adapter (no credential, no token). */
export interface MktConnection {
  adapterId: string;
  /** True while connected; a disconnect keeps the row (the trail). */
  active: boolean;
  on: string;
  by: string;
}

/** The dated history of a record (campaign, form, event...). */
export interface MktHistory {
  id: string;
  recordKind: string;
  recordId: string;
  on: string;
  by: string;
  kind: string;
  text: string;
}

export interface MktCounters {
  campaign: number; template: number; segment: number; person: number;
  consent: number; delivery: number; post: number; spend: number;
  link: number; form: number; submission: number; event: number;
  registration: number; content: number; history: number;
}

export interface MktState {
  campaigns: MktCampaign[];
  templates: MktTemplate[];
  segments: MktSegment[];
  people: MktPerson[];
  consents: MktConsent[];
  deliveries: MktDelivery[];
  posts: MktPost[];
  spends: MktSpend[];
  links: MktLink[];
  forms: MktForm[];
  submissions: MktSubmission[];
  events: MktEvent[];
  registrations: MktRegistration[];
  content: MktContent[];
  connections: MktConnection[];
  history: MktHistory[];
  /** Made in the reducer so a StrictMode replay is sound. */
  next: MktCounters;
}

export interface MktSlice { marketing: MktState }

export const MKT_INITIAL: MktState = {
  campaigns: [], templates: [], segments: [], people: [], consents: [],
  deliveries: [], posts: [], spends: [], links: [], forms: [],
  submissions: [], events: [], registrations: [], content: [],
  connections: [], history: [],
  next: { campaign: 1, template: 1, segment: 1, person: 1, consent: 1,
    delivery: 1, post: 1, spend: 1, link: 1, form: 1, submission: 1,
    event: 1, registration: 1, content: 1, history: 1 },
};

/** The state's rows with the seeded rows in front (seed.ts). */
export interface World {
  campaigns: MktCampaign[];
  templates: MktTemplate[];
  segments: MktSegment[];
  people: MktPerson[];
  consents: MktConsent[];
  deliveries: MktDelivery[];
  posts: MktPost[];
  spends: MktSpend[];
  links: MktLink[];
  forms: MktForm[];
  submissions: MktSubmission[];
  events: MktEvent[];
  registrations: MktRegistration[];
  content: MktContent[];
  connections: MktConnection[];
  history: MktHistory[];
}
