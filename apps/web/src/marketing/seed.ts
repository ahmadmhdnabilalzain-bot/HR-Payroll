import type {
  MktCampaign, MktConnection, MktConsent, MktContent, MktDelivery,
  MktEvent, MktForm, MktHistory, MktLink, MktPerson, MktPost,
  MktRegistration, MktSegment, MktSpend, MktSubmission, MktTemplate,
} from "./model";

/**
 * Fictional demo rows for Zarqan Demo Bank (the demo clock is
 * 2026-10-27). They post nothing and move no headline figure: spend is
 * a typed-in note, not a journal. Seeded rows sit in front of the
 * state's own rows (world.ts); an action on a seeded row copies it into
 * the state. Every address ends in `.example`.
 */
const O = "emp-011";
const M = "emp-012";

const camp = (n: number, c: Partial<MktCampaign> & Pick<MktCampaign,
  "name" | "nameAr" | "channel" | "state" | "on">): MktCampaign => ({
  id: `camp-s${n}`, platform: "", subject: "", body: "", bodyAr: "",
  templateId: "", segmentId: "", formId: "", utmSource: "", utmMedium: "",
  utmCampaign: "", landing: "", scheduledOn: "", owner: O, note: "",
  decidedBy: "", decidedOn: "", declineNote: "", sentOn: "", ...c });

export const SEED_CAMPAIGNS: readonly MktCampaign[] = [
  camp(1, { name: "Business account welcome", nameAr: "ترحيب بحساب الأعمال",
    channel: "email", state: "sent", on: "2026-10-05",
    subject: "Welcome to business banking",
    body: "Hello {first_name}, thank you for your interest in a business " +
      "account. Here is how it works and who to speak to.",
    bodyAr: "مرحباً {first_name}، شكراً لاهتمامكم بحساب الأعمال. " +
      "إليكم الخطوات والجهة التي يمكنكم التواصل معها.",
    templateId: "tpl-s1", segmentId: "seg-s4", formId: "form-s1",
    utmSource: "newsletter", utmMedium: "email",
    utmCampaign: "business-welcome",
    landing: "https://www.zarqan-demo.example/business",
    decidedBy: M, decidedOn: "2026-10-08", sentOn: "2026-10-12" }),
  camp(2, { name: "SME banking morning invitation",
    nameAr: "دعوة إلى صباح الأعمال الصغيرة", channel: "email",
    state: "scheduled", on: "2026-10-20", subject: "You are invited",
    body: "Hello {first_name}, join our short morning session for small " +
      "companies. Reply to book a place.",
    bodyAr: "مرحباً {first_name}، انضموا إلى جلستنا الصباحية القصيرة " +
      "للشركات الصغيرة. ردّوا على الرسالة لحجز مقعد.",
    templateId: "tpl-s2", segmentId: "seg-s1", formId: "form-s2",
    utmSource: "newsletter", utmMedium: "email", utmCampaign: "sme-morning",
    landing: "https://www.zarqan-demo.example/events/sme-morning",
    decidedBy: M, decidedOn: "2026-10-23", scheduledOn: "2026-11-02" }),
  camp(3, { name: "Company cards: short reminder",
    nameAr: "تذكير موجز ببطاقات الشركات", channel: "message",
    state: "waiting", on: "2026-10-26", templateId: "tpl-s3",
    segmentId: "seg-s1", body: "Hello {first_name}, a reminder about " +
      "company cards. Reply STOP to opt out.",
    bodyAr: "مرحباً {first_name}، تذكير ببطاقات الشركات. " +
      "للإلغاء أرسلوا STOP.",
    utmSource: "message", utmMedium: "message",
    utmCampaign: "cards-reminder",
    landing: "https://www.zarqan-demo.example/cards" }),
  camp(4, { name: "LinkedIn: SME webinar teaser",
    nameAr: "لينكدإن: تشويقة ندوة الأعمال الصغيرة", channel: "social",
    platform: "linkedin", state: "sent", on: "2026-10-14",
    body: "Our next session for small companies is open for " +
      "registration. Link in the comments.",
    bodyAr: "جلستنا القادمة للشركات الصغيرة مفتوحة للتسجيل. " +
      "الرابط في التعليقات.", templateId: "tpl-s4",
    formId: "form-s2", utmSource: "linkedin", utmMedium: "social",
    utmCampaign: "sme-webinar",
    landing: "https://www.zarqan-demo.example/events/sme-webinar",
    decidedBy: M, decidedOn: "2026-10-15", sentOn: "2026-10-16" }),
  camp(5, { name: "Savings account tips", nameAr: "نصائح حساب التوفير",
    channel: "email", state: "draft", on: "2026-10-26",
    subject: "Simple savings tips", segmentId: "seg-s4",
    body: "Hello {first_name}, three ideas to start saving.",
    bodyAr: "مرحباً {first_name}، ثلاث أفكار لبدء الادخار.",
    utmSource: "newsletter", utmMedium: "email",
    utmCampaign: "savings-tips" }),
];

export const SEED_TEMPLATES: readonly MktTemplate[] = [
  { id: "tpl-s1", name: "Welcome message", nameAr: "رسالة ترحيب",
    channel: "email", subject: "Welcome",
    body: "Hello {first_name}, thank you for getting in touch. " +
      "{company} is on our list.", bodyAr: "مرحباً {first_name}، " +
      "شكراً لتواصلكم. {company} ضمن قائمتنا.", owner: O, on: "2026-09-01" },
  { id: "tpl-s2", name: "Event invitation", nameAr: "دعوة إلى فعالية",
    channel: "email", subject: "You are invited",
    body: "Hello {first_name}, we would like to invite you to our next " +
      "session.", bodyAr: "مرحباً {first_name}، يسرّنا دعوتكم إلى " +
      "جلستنا القادمة.", owner: O, on: "2026-09-01" },
  { id: "tpl-s3", name: "Short reminder", nameAr: "تذكير موجز",
    channel: "message", subject: "", body: "Hello {first_name}, a short " +
      "reminder from us.", bodyAr: "مرحباً {first_name}، تذكير موجز منا.",
    owner: O, on: "2026-09-01" },
  { id: "tpl-s4", name: "Post: a useful tip", nameAr: "منشور: نصيحة مفيدة",
    channel: "social", subject: "", body: "A tip our team shares with " +
      "customers every week.", bodyAr: "نصيحة يشاركها فريقنا مع " +
      "العملاء كل أسبوع.", owner: O, on: "2026-09-01" },
];

const seg = (n: number, name: string, nameAr: string,
  more: Partial<MktSegment>): MktSegment => ({ id: `seg-s${n}`, name,
  nameAr, base: "crm-contacts", leadState: "", source: "",
  needEmail: false, needPhone: false, owner: O, on: "2026-09-01", ...more });

export const SEED_SEGMENTS: readonly MktSegment[] = [
  seg(1, "All CRM contacts", "كل جهات اتصال المبيعات",
    { base: "crm-contacts" }),
  seg(2, "Qualified leads", "عملاء محتملون مؤهلون",
    { base: "crm-leads", leadState: "qualified" }),
  seg(3, "New website leads", "عملاء محتملون جدد من الموقع",
    { base: "crm-leads", leadState: "new", source: "website" }),
  seg(4, "Our own subscribers", "مشتركونا",
    { base: "own", needEmail: true }),
];

const person = (n: number, name: string, email: string, phone: string,
  company: string, origin: MktPerson["origin"], on: string): MktPerson =>
  ({ id: `per-s${n}`, name, email, phone, company, origin, owner: O, on });

export const SEED_PEOPLE: readonly MktPerson[] = [
  person(1, "Layla Haddad", "layla@oasis-trading.example",
    "+971 50 000 0201", "Oasis Trading LLC", "form", "2026-09-18"),
  person(2, "Rashid Al Mazrouei", "rashid@horizon-fit.example",
    "+971 50 000 0202", "Horizon Fitness", "form", "2026-09-25"),
  person(3, "Noura Siddiqui", "noura@pearl-clinic.example",
    "+971 50 000 0203", "Pearl Clinic", "event", "2026-10-17"),
  person(4, "Sami Karimi", "sami@gulf-print.example",
    "+971 50 000 0204", "Gulf Print House", "event", "2026-10-17"),
  person(5, "Hind Al Ketbi", "hind@desert-rose.example",
    "+971 50 000 0205", "Desert Rose Cafe", "manual", "2026-10-02"),
];

const consent = (n: number, key: string, status: MktConsent["status"],
  via: MktConsent["via"], on: string, channel: MktConsent["channel"] =
  "email"): MktConsent => ({ id: `con-s${n}`, key, channel, status, via,
  ref: "", by: O, on });

export const SEED_CONSENTS: readonly MktConsent[] = [
  consent(1, "layla@oasis-trading.example", "recorded", "form",
    "2026-09-18"),
  consent(2, "rashid@horizon-fit.example", "recorded", "form",
    "2026-09-25"),
  consent(3, "noura@pearl-clinic.example", "recorded", "event",
    "2026-10-17"),
  consent(4, "sami@gulf-print.example", "recorded", "event", "2026-10-17"),
  consent(5, "hind@desert-rose.example", "recorded", "manual",
    "2026-10-02"),
  consent(6, "hind@desert-rose.example", "opted-out", "opt-out",
    "2026-10-14"),
  consent(7, "hassan@marsa-fresh.example", "recorded", "manual",
    "2026-09-02"),
  consent(8, "salma@noor-dental.example", "recorded", "manual",
    "2026-09-02"),
  consent(9, "tariq@dune-logistics.example", "recorded", "manual",
    "2026-09-02"),
  consent(10, "reem@falcon-crest.example", "recorded", "form",
    "2026-09-20"),
  consent(11, "amna@noor-dental.example", "opted-out", "opt-out",
    "2026-10-01"),
  consent(12, "971500000101", "recorded", "manual", "2026-09-02",
    "message"),
  consent(13, "971500000102", "recorded", "manual", "2026-09-02",
    "message"),
];

const del = (n: number, key: string, name: string, opened: boolean,
  clicked: boolean, status: MktDelivery["status"] = "delivered",
  reason: MktDelivery["reason"] = ""): MktDelivery => ({
  id: `del-s${n}`, campaignId: "camp-s1", key, name,
  to: key.includes("@") ? key : "", status, reason, opened, clicked,
  on: "2026-10-12" });

/** camp-s1 went to the four subscribers who have e-mail and consent;
 * the fifth opted out and was skipped. */
export const SEED_DELIVERIES: readonly MktDelivery[] = [
  del(1, "layla@oasis-trading.example", "Layla Haddad", true, true),
  del(2, "rashid@horizon-fit.example", "Rashid Al Mazrouei", true, false),
  del(3, "noura@pearl-clinic.example", "Noura Siddiqui", false, false),
  del(4, "sami@gulf-print.example", "Sami Karimi", true, false),
  del(5, "hind@desert-rose.example", "Hind Al Ketbi", false, false,
    "skipped", "opted-out"),
];

export const SEED_POSTS: readonly MktPost[] = [
  { id: "post-s1", campaignId: "camp-s4", platform: "linkedin",
    on: "2026-10-16", reach: 5400, engagements: 312, clicks: 96 },
];

export const SEED_SPENDS: readonly MktSpend[] = [
  { id: "sp-s1", campaignId: "camp-s1", on: "2026-10-12",
    amount: 120_000, note: "Design and mailing tool time", by: O },
  { id: "sp-s2", campaignId: "camp-s4", on: "2026-10-16",
    amount: 240_000, note: "Boosted post, entered by hand", by: O },
  { id: "sp-s3", campaignId: "camp-s2", on: "2026-10-21",
    amount: 80_000, note: "Room and refreshments estimate", by: O },
];

const lnk = (n: number, campaignId: string, label: string, base: string,
  source: string, medium: string, campaign: string, clicks: number):
  MktLink => ({ id: `lnk-s${n}`, campaignId, label, base, source, medium,
  campaign, term: "", content: "", clicks, owner: O, on: "2026-10-05",
  url: `${base}?utm_source=${source}&utm_medium=${medium}` +
    `&utm_campaign=${campaign}` });

export const SEED_LINKS: readonly MktLink[] = [
  lnk(1, "camp-s1", "Welcome e-mail button",
    "https://www.zarqan-demo.example/business", "newsletter", "email",
    "business-welcome", 41),
  lnk(2, "camp-s4", "LinkedIn teaser link",
    "https://www.zarqan-demo.example/events/sme-webinar", "linkedin",
    "social", "sme-webinar", 96),
];

export const SEED_FORMS: readonly MktForm[] = [
  { id: "form-s1", name: "Business account enquiry",
    nameAr: "استفسار عن حساب الأعمال", campaignId: "camp-s1", eventId: "",
    askPhone: true, askCompany: true, askMessage: true,
    consentText: "I agree to receive messages about this enquiry and " +
      "related services. I can opt out at any time.",
    consentTextAr: "أقبل تلقي رسائل بخصوص هذا الاستفسار والخدمات " +
      "ذات الصلة. يمكنني إلغاء الاشتراك في أي وقت.", state: "live",
    owner: O, on: "2026-10-01" },
  { id: "form-s2", name: "SME morning registration",
    nameAr: "التسجيل في صباح الأعمال الصغيرة", campaignId: "camp-s4",
    eventId: "evt-s1", askPhone: true, askCompany: true,
    askMessage: false, consentText: "I agree to receive the " +
      "joining details and one reminder.",
    consentTextAr: "أقبل تلقي تفاصيل الانضمام وتذكير واحد.",
    state: "live", owner: O, on: "2026-10-14" },
];

const sub = (n: number, formId: string, campaignId: string, name: string,
  email: string, company: string, leadId: string, utm: string,
  src: string, med: string, on: string): MktSubmission => ({
  id: `sub-s${n}`, formId, campaignId, name, email, phone: "", company,
  message: "", consent: true, utmSource: src, utmMedium: med,
  utmCampaign: utm, crm: "linked", leadId, by: O, on });

/** Four captures that match fictional CRM leads of the seed. */
export const SEED_SUBMISSIONS: readonly MktSubmission[] = [
  sub(1, "form-s1", "camp-s1", "Khalid Siddiqui",
    "khalid@sandstone.example", "Sandstone Interiors", "lead-s07",
    "business-welcome", "newsletter", "email", "2026-10-13"),
  sub(2, "form-s1", "camp-s1", "Mina Joseph", "mina@palm-court.example",
    "Palm Court Salon", "lead-s06", "business-welcome", "newsletter",
    "email", "2026-10-14"),
  sub(3, "form-s2", "camp-s4", "Hamdan Al Ali",
    "hamdan@auto-spares.example", "Hamdan Auto Spares", "lead-s08",
    "sme-webinar", "linkedin", "social", "2026-10-17"),
  sub(4, "form-s1", "", "Reem Al Blooshi", "reem@falcon-crest.example",
    "Falcon Crest Contracting LLC", "lead-s04", "", "", "", "2026-09-22"),
];

export const SEED_EVENTS: readonly MktEvent[] = [
  { id: "evt-s1", title: "SME banking morning", titleAr: "صباح الأعمال " +
    "الصغيرة المصرفي", kind: "webinar", date: "2026-11-12",
  time: "10:00", minutes: 60, place: "Joined with the company's own " +
    "meeting tool", capacity: 40, campaignId: "camp-s2", state: "open",
  note: "A short session for owners of small companies.", owner: O,
  on: "2026-10-14" },
  { id: "evt-s2", title: "Branch open day", titleAr: "يوم مفتوح في الفرع",
    kind: "event", date: "2026-10-17", time: "09:30", minutes: 180,
    place: "Main branch, ground floor", capacity: 30, campaignId: "",
    state: "held", note: "Walk-in conversations with the branch team.",
    owner: O, on: "2026-09-20" },
  { id: "evt-s3", title: "Cards and cash flow", titleAr: "البطاقات " +
    "والتدفق النقدي", kind: "webinar", date: "2026-12-03", time: "11:00",
  minutes: 45, place: "Joined with the company's own meeting tool",
  capacity: 25, campaignId: "", state: "draft",
  note: "Draft: topics and speakers to be confirmed.", owner: O,
  on: "2026-10-25" },
];

const reg = (n: number, eventId: string, name: string, email: string,
  company: string, state: MktRegistration["state"], on: string):
  MktRegistration => ({ id: `reg-s${n}`, eventId, name, email, phone: "",
  company, consent: true, state, utmCampaign: "", crm: "own", leadId: "",
  by: O, on });

export const SEED_REGISTRATIONS: readonly MktRegistration[] = [
  reg(1, "evt-s1", "Layla Haddad", "layla@oasis-trading.example",
    "Oasis Trading LLC", "registered", "2026-10-18"),
  reg(2, "evt-s1", "Rashid Al Mazrouei", "rashid@horizon-fit.example",
    "Horizon Fitness", "registered", "2026-10-19"),
  reg(3, "evt-s2", "Noura Siddiqui", "noura@pearl-clinic.example",
    "Pearl Clinic", "attended", "2026-10-10"),
  reg(4, "evt-s2", "Sami Karimi", "sami@gulf-print.example",
    "Gulf Print House", "attended", "2026-10-11"),
  reg(5, "evt-s2", "Hala Nasser", "hala@bay-dental.example",
    "Bay Dental", "no-show", "2026-10-12"),
];

export const SEED_CONTENT: readonly MktContent[] = [
  { id: "cnt-s1", title: "Webinar countdown post", titleAr: "منشور العد " +
    "التنازلي للندوة", channel: "social", platform: "linkedin",
  date: "2026-11-05", state: "drafting", campaignId: "camp-s4",
  owner: O, note: "", on: "2026-10-22" },
  { id: "cnt-s2", title: "Savings tips carousel", titleAr: "منشور نصائح " +
    "الادخار", channel: "social", platform: "instagram",
  date: "2026-11-09", state: "idea", campaignId: "camp-s5", owner: O,
  note: "", on: "2026-10-24" },
  { id: "cnt-s3", title: "Open day photos", titleAr: "صور اليوم المفتوح",
    channel: "social", platform: "facebook", date: "2026-10-20",
    state: "posted", campaignId: "", owner: O, note: "", on: "2026-10-18" },
];

export const SEED_CONNECTIONS: readonly MktConnection[] = [
  { adapterId: "demo-linkedin", active: true, on: "2026-10-01", by: O },
  { adapterId: "demo-instagram", active: true, on: "2026-10-01", by: O },
  { adapterId: "demo-site", active: true, on: "2026-10-01", by: O },
  { adapterId: "demo-seo", active: true, on: "2026-10-01", by: O },
  { adapterId: "demo-ai-answers", active: true, on: "2026-10-01", by: O },
];

const h = (n: number, recordKind: string, recordId: string, on: string,
  kind: string, text: string): MktHistory => ({ id: `hist-s${n}`,
  recordKind, recordId, on, by: O, kind, text });

export const SEED_HISTORY: readonly MktHistory[] = [
  h(1, "campaign", "camp-s1", "2026-10-05", "created",
    "Business account welcome"),
  h(2, "campaign", "camp-s1", "2026-10-08", "signed-off", ""),
  h(3, "campaign", "camp-s1", "2026-10-12", "sent", ""),
  h(4, "campaign", "camp-s2", "2026-10-23", "signed-off", ""),
  h(5, "campaign", "camp-s2", "2026-10-24", "scheduled", "2026-11-02"),
  h(6, "campaign", "camp-s3", "2026-10-26", "submitted", ""),
  h(7, "campaign", "camp-s4", "2026-10-16", "sent", ""),
];
