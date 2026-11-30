import type { Channel, ConsentChannel, ContentState, EventKind,
  EventState, Platform, RegState, SegmentBase } from "./model";

/**
 * Every action of the Marketing module (the reducer is state.ts). Each
 * carries `by` (a person id) and `on` (the demo clock's day,
 * `YYYY-MM-DD`) because a reducer never reads the clock. Ids are made
 * in the reducer; an input with `id: ""` is new. A decision is "sign
 * off" or "decline", never "approved".
 */
export interface CampaignInput {
  id: string; name: string; nameAr: string; channel: Channel;
  platform: Platform | ""; subject: string; body: string; bodyAr: string;
  templateId: string; segmentId: string; formId: string;
  utmSource: string; utmMedium: string; utmCampaign: string;
  landing: string; note: string;
}
export interface TemplateInput {
  id: string; name: string; nameAr: string; channel: Channel;
  subject: string; body: string; bodyAr: string;
}
export interface SegmentInput {
  id: string; name: string; nameAr: string; base: SegmentBase;
  leadState: string; source: string; needEmail: boolean;
  needPhone: boolean;
}
export interface PersonInput {
  name: string; email: string; phone: string; company: string;
  /** Record consent for these channels at the same time. */
  consentEmail: boolean; consentMessage: boolean;
}
export interface LinkInput {
  id: string; campaignId: string; label: string; base: string;
  source: string; medium: string; campaign: string; term: string;
  content: string;
}
export interface FormInput {
  id: string; name: string; nameAr: string; campaignId: string;
  eventId: string; askPhone: boolean; askCompany: boolean;
  askMessage: boolean; consentText: string; consentTextAr: string;
}
export interface SubmissionInput {
  formId: string; name: string; email: string; phone: string;
  company: string; message: string; consent: boolean;
  utmSource: string; utmMedium: string; utmCampaign: string;
}
export interface EventInput {
  id: string; title: string; titleAr: string; kind: EventKind;
  date: string; time: string; minutes: number; place: string;
  capacity: number; campaignId: string; note: string;
}
export interface RegisterInput {
  eventId: string; name: string; email: string; phone: string;
  company: string; consent: boolean; utmCampaign: string;
}
export interface ContentInput {
  id: string; title: string; titleAr: string; channel: Channel;
  platform: Platform | ""; date: string; campaignId: string;
  note: string;
}

export type MktAction =
  // Templates, segments, people, consent.
  | { type: "mkt-template-save"; template: TemplateInput; by: string;
    on: string }
  | { type: "mkt-segment-save"; segment: SegmentInput; by: string;
    on: string }
  | { type: "mkt-person-add"; person: PersonInput; by: string; on: string }
  | { type: "mkt-consent-set"; key: string; channel: ConsentChannel;
    status: "recorded" | "opted-out"; by: string; on: string }
  // Campaigns: write, sign off, schedule, send (demo), cancel.
  | { type: "mkt-campaign-save"; campaign: CampaignInput; by: string;
    on: string }
  | { type: "mkt-campaign-submit"; id: string; by: string; on: string }
  | { type: "mkt-campaign-takeback"; id: string; by: string; on: string }
  | { type: "mkt-campaign-signoff"; id: string; by: string; on: string }
  | { type: "mkt-campaign-decline"; id: string; note: string; by: string;
    on: string }
  | { type: "mkt-campaign-schedule"; id: string; scheduledOn: string;
    by: string; on: string }
  | { type: "mkt-campaign-send"; id: string; by: string; on: string }
  | { type: "mkt-campaign-cancel"; id: string; by: string; on: string }
  | { type: "mkt-run-due"; by: string; on: string }
  // Spend (entered by hand), links, forms.
  | { type: "mkt-spend-add"; campaignId: string; amount: number;
    spentOn: string; note: string; by: string; on: string }
  | { type: "mkt-spend-remove"; id: string; by: string; on: string }
  | { type: "mkt-link-save"; link: LinkInput; by: string; on: string }
  | { type: "mkt-link-click"; id: string; by: string; on: string }
  | { type: "mkt-form-save"; form: FormInput; by: string; on: string }
  | { type: "mkt-form-state"; id: string; state: "live" | "paused";
    by: string; on: string }
  | { type: "mkt-form-submit"; submission: SubmissionInput; by: string;
    on: string }
  // Events and webinars, registration.
  | { type: "mkt-event-save"; event: EventInput; by: string; on: string }
  | { type: "mkt-event-state"; id: string; state: EventState; by: string;
    on: string }
  | { type: "mkt-register"; registration: RegisterInput; by: string;
    on: string }
  | { type: "mkt-register-state"; id: string; state: RegState; by: string;
    on: string }
  // The content calendar, the demo connections.
  | { type: "mkt-content-save"; content: ContentInput; by: string;
    on: string }
  | { type: "mkt-content-state"; id: string; state: ContentState;
    by: string; on: string }
  | { type: "mkt-connect"; adapterId: string; by: string; on: string }
  | { type: "mkt-disconnect"; adapterId: string; by: string; on: string };

export const MKT_TYPES = ["mkt-template-save", "mkt-segment-save",
  "mkt-person-add", "mkt-consent-set", "mkt-campaign-save",
  "mkt-campaign-submit", "mkt-campaign-takeback", "mkt-campaign-signoff",
  "mkt-campaign-decline", "mkt-campaign-schedule", "mkt-campaign-send",
  "mkt-campaign-cancel", "mkt-run-due", "mkt-spend-add",
  "mkt-spend-remove", "mkt-link-save", "mkt-link-click", "mkt-form-save",
  "mkt-form-state", "mkt-form-submit", "mkt-event-save",
  "mkt-event-state", "mkt-register", "mkt-register-state",
  "mkt-content-save", "mkt-content-state", "mkt-connect",
  "mkt-disconnect"] as const satisfies readonly MktAction["type"][];
