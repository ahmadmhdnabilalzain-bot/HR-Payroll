import type {
  CrmActivity,
  CrmAttachment,
  CrmCompany,
  CrmContact,
  CrmEvent,
  CrmLead,
  CrmOpportunity,
  CrmQuote,
  CrmQuoteLine,
  CrmQuoteVersion,
  CrmRenewal,
  CrmRecordKind,
} from "../api/contract";

/**
 * A bank's sales desk before anyone acts in the demo (template
 * bank-products): five companies, eight leads, eight opportunities over
 * every stage, three quotations, one renewal, six activities. All names
 * are FICTIONAL; the owners are real people of the demo roster (the
 * relationship managers, emp-011 to emp-015). Dated on or before the
 * demo clock (2026-10-27). The module is off by default, so the seeded
 * rows never reach Home, the goldens or any headline figure.
 *
 * The seed is code, not state: the start state stays plain data.
 * Quote lines are single sample lines with no price list behind them.
 */
const D = (n: number): number => n * 100;
const NONE = { companyId: null, contactId: null, oppId: null } as const;

const company = (n: number, name: string, nameAr: string, trn: string,
  city: string, owner: string, on: string): CrmCompany => ({
  id: `comp-s${n}`, name, nameAr, trn, city, owner, on,
  customerId: null });

export const SEED_COMPANIES: readonly CrmCompany[] = [
  company(1, "Marsa Fresh Foods LLC", "مرسى للأغذية الطازجة ذ.م.م",
    "100345678900003", "Abu Dhabi", "emp-014", "2026-08-12"),
  company(2, "Noor Dental Clinic LLC", "عيادة نور للأسنان ذ.م.م",
    "100456123400003", "Al Ain", "emp-012", "2025-09-30"),
  company(3, "Dune Logistics FZ-LLC", "ديون للخدمات اللوجستية",
    "100567234500003", "Abu Dhabi", "emp-013", "2026-06-02"),
  company(4, "Falcon Crest Contracting LLC", "فالكون كرست للمقاولات ذ.م.م",
    "100678345600003", "Abu Dhabi", "emp-015", "2026-09-04"),
  company(5, "Saffron Bay Restaurants LLC", "مطاعم خليج الزعفران ذ.م.م",
    "100789456700003", "Abu Dhabi", "emp-011", "2026-10-19"),
];

const contact = (n: number, name: string, title: string,
  companyId: string, email: string, phone: string, owner: string,
  on: string): CrmContact => ({ id: `cont-s${n}`, name, title, companyId,
  email, phone, owner, on });

export const SEED_CONTACTS: readonly CrmContact[] = [
  contact(1, "Hassan Al Rumaithi", "Finance director", "comp-s1",
    "hassan@marsa-fresh.example", "+971 50 000 0101", "emp-014",
    "2026-08-12"),
  contact(2, "Dr Salma Al Neyadi", "Owner", "comp-s2",
    "salma@noor-dental.example", "+971 50 000 0102", "emp-012",
    "2025-09-30"),
  contact(3, "Tariq Mansoor", "Operations manager", "comp-s3",
    "tariq@dune-logistics.example", "+971 50 000 0103", "emp-013",
    "2026-06-02"),
  contact(4, "Reem Al Blooshi", "Office manager", "comp-s4",
    "reem@falcon-crest.example", "+971 50 000 0104", "emp-015",
    "2026-09-04"),
  contact(5, "Omar Haddad", "Managing partner", "comp-s5",
    "omar@saffron-bay.example", "+971 50 000 0105", "emp-011",
    "2026-10-19"),
  contact(6, "Amna Al Suwaidi", "Accounts", "comp-s2",
    "amna@noor-dental.example", "+971 50 000 0106", "emp-012",
    "2025-10-02"),
];

const lead = (n: number, name: string, contactName: string, source: string,
  offerType: string, state: CrmLead["state"], owner: string, on: string,
  more: Partial<CrmLead> = {}): CrmLead => ({
  id: `lead-s0${n}`, name, contactName,
  email: "", phone: "", source, offerType, state, owner, on,
  values: {}, note: "", reason: "", ...NONE, ...more });

export const SEED_LEADS: readonly CrmLead[] = [
  lead(1, "Marsa Fresh Foods LLC", "Hassan Al Rumaithi", "referral",
    "loan", "converted", "emp-014", "2026-08-05",
    { companyId: "comp-s1", contactId: "cont-s1", oppId: "opp-s1" }),
  lead(2, "Noor Dental Clinic LLC", "Dr Salma Al Neyadi", "walk-in",
    "savings", "converted", "emp-012", "2026-07-21",
    { companyId: "comp-s2", contactId: "cont-s2", oppId: "opp-s2" }),
  lead(3, "Dune Logistics FZ-LLC", "Tariq Mansoor", "website",
    "account", "converted", "emp-013", "2026-09-10",
    { companyId: "comp-s3", contactId: "cont-s3", oppId: "opp-s3" }),
  lead(4, "Falcon Crest Contracting LLC", "Reem Al Blooshi", "campaign",
    "card", "converted", "emp-015", "2026-09-22",
    { companyId: "comp-s4", contactId: "cont-s4", oppId: "opp-s4" }),
  lead(5, "Al Reem Bakery", "Yousef Karimi", "walk-in", "account",
    "disqualified", "emp-011", "2026-09-15",
    { reason: "no-response",
      note: "Two calls and a visit, no reply." }),
  lead(6, "Palm Court Salon", "Mina Joseph", "website", "card", "new",
    "emp-015", "2026-10-26"),
  lead(7, "Sandstone Interiors", "Khalid Siddiqui", "campaign",
    "account", "working", "emp-013", "2026-10-20"),
  lead(8, "Hamdan Auto Spares", "Hamdan Al Ali", "referral", "loan",
    "qualified", "emp-012", "2026-10-14"),
];

const BAND: CrmOpportunity["values"] = { "salary-band": "band-b" };

const opp = (n: number, name: string, companyId: string,
  contactId: string, leadId: string | null, offerType: string,
  stage: string, value: number, closeBy: string, owner: string, on: string,
  more: Partial<CrmOpportunity> = {}): CrmOpportunity => ({
  id: `opp-s${n}`, name, companyId, contactId, leadId, offerType, stage,
  value, closeBy, owner, on, values: {}, note: "", lostReason: "",
  closedOn: null, termMonths: null, renewsOppId: null, ...more });

export const SEED_OPPS: readonly CrmOpportunity[] = [
  opp(1, "Marsa Fresh Foods: working-capital facility", "comp-s1",
    "cont-s1", "lead-s01", "loan", "under-review", D(250_000),
    "2026-11-30", "emp-014", "2026-08-12", { values: BAND }),
  opp(2, "Noor Dental: savings deposit", "comp-s2", "cont-s2",
    "lead-s02", "savings", "application", D(120_000), "2026-11-15",
    "emp-012", "2026-07-28", { values: BAND }),
  opp(3, "Dune Logistics: business account", "comp-s3", "cont-s3",
    "lead-s03", "account", "meeting", D(15_000), "2026-12-10",
    "emp-013", "2026-09-12", { values: BAND }),
  opp(4, "Falcon Crest: company cards", "comp-s4", "cont-s4",
    "lead-s04", "card", "contacted", D(6_000), "2026-12-20", "emp-015",
    "2026-09-25"),
  opp(5, "Saffron Bay: business account", "comp-s5", "cont-s5", null,
    "account", "new", D(8_000), "2027-01-15", "emp-011", "2026-10-19"),
  opp(6, "Falcon Crest: equipment finance", "comp-s4", "cont-s4", null,
    "loan", "meeting", D(180_000), "2026-12-31", "emp-015",
    "2026-09-30", { values: BAND }),
  opp(7, "Noor Dental: practice card", "comp-s2", "cont-s6", null,
    "card", "won", D(4_500), "2025-11-10", "emp-012", "2025-10-06",
    { values: BAND, closedOn: "2025-11-10", termMonths: 12 }),
  opp(8, "Dune Logistics: fleet finance", "comp-s3", "cont-s3", null,
    "loan", "lost", D(95_000), "2026-09-30", "emp-013", "2026-06-15",
    { lostReason: "other-bank", closedOn: "2026-09-14",
      values: BAND }),
  opp(9, "Falcon Crest: staff savings plan", "comp-s4", "cont-s4", null,
    "savings", "won", D(60_000), "2025-12-12", "emp-014", "2025-11-03",
    { values: BAND, closedOn: "2025-12-12", termMonths: 12 }),
  opp(10, "Marsa Fresh Foods: payroll account", "comp-s1", "cont-s1",
    null, "account", "won", D(22_000), "2026-10-15", "emp-014",
    "2026-09-14", { values: BAND, closedOn: "2026-10-08",
      termMonths: 12 }),
];

const line = (id: string, description: string, offerType: string,
  unit: number): CrmQuoteLine => ({ id, offerType, description,
  qtyMilli: 1000, unit, discountBp: 0 });

const version = (n: number, lines: CrmQuoteLine[], validUntil: string,
  by: string, on: string): CrmQuoteVersion => ({ n, lines, validUntil, by,
  on, note: "" });

const quote = (n: number, oppId: string, companyId: string,
  contactId: string, current: CrmQuoteVersion,
  history: CrmQuoteVersion[], more: Partial<CrmQuote>): CrmQuote => ({
  id: `quote-s${n}`, ref: `Q-S0${n}`, oppId, companyId, contactId,
  current, history, state: "draft", by: current.by, on: current.on,
  submittedBy: null, needs: null, decidedBy: null, decidedOn: null,
  decideReason: "", sentOn: null, answeredOn: null, nudges: [],
  customerId: null, invoiceDraftId: null, ...more });

export const SEED_QUOTES: readonly CrmQuote[] = [
  quote(1, "opp-s1", "comp-s1", "cont-s1",
    version(2, [line("ql-s1", "Facility arrangement and set-up",
      "loan", D(60_000))], "2026-11-11", "emp-014", "2026-10-12"),
    [version(1, [line("ql-s0", "Facility arrangement and set-up",
      "loan", D(65_000))], "2026-10-31", "emp-014", "2026-10-01")],
    { state: "sent", submittedBy: "emp-014", needs: "sales_manager",
      decidedBy: "emp-011", decidedOn: "2026-10-13",
      sentOn: "2026-10-14", nudges: ["2026-10-17"] }),
  quote(2, "opp-s2", "comp-s2", "cont-s2",
    version(1, [line("ql-s2", "Deposit set-up and advisory",
      "savings", D(75_000))], "2026-11-25", "emp-012", "2026-10-26"),
    [], { state: "waiting", submittedBy: "emp-012",
      needs: "sales_manager" }),
  quote(3, "opp-s7", "comp-s2", "cont-s6",
    version(1, [line("ql-s3", "Practice card, annual",
      "card", D(4_500))], "2025-11-30", "emp-012", "2025-10-28"),
    [], { state: "accepted", submittedBy: "emp-012",
      needs: "sales_manager", decidedBy: "emp-011",
      decidedOn: "2025-10-29", sentOn: "2025-11-03",
      answeredOn: "2025-11-07" }),
];

export const SEED_RENEWALS: readonly CrmRenewal[] = [
  { id: "ren-s1", oppId: "opp-s7", dueOn: "2026-11-10",
    remindOn: "2026-10-11", state: "open", owner: "emp-012",
    on: "2025-11-10", renewalOppId: null },
  { id: "ren-s2", oppId: "opp-s9", dueOn: "2026-12-12",
    remindOn: "2026-11-12", state: "open", owner: "emp-014",
    on: "2025-12-12", renewalOppId: null },
];

const act = (n: number, type: CrmActivity["type"],
  kind: CrmActivity["kind"], subject: string,
  recordKind: CrmRecordKind, recordId: string, owner: string,
  due: string | null, on: string,
  more: Partial<CrmActivity> = {}): CrmActivity => ({ id: `act-s${n}`,
  type, kind, subject, note: "", recordKind, recordId, owner, due,
  doneOn: null, doneBy: null, by: owner, on, origin: "hand", ...more });

export const SEED_ACTIVITIES: readonly CrmActivity[] = [
  act(1, "call", "call", "Introductory call to Palm Court Salon", "lead",
    "lead-s06", "emp-015", "2026-10-28", "2026-10-26"),
  act(2, "meeting", "meeting", "Branch meeting with Dune Logistics",
    "opportunity", "opp-s3", "emp-013", "2026-10-29", "2026-10-23"),
  act(3, "task", "task", "Collect the updated salary letter",
    "opportunity", "opp-s1", "emp-014", "2026-10-22", "2026-10-15"),
  act(4, "call", "call", "Call about the company cards", "opportunity",
    "opp-s4", "emp-015", "2026-10-20", "2026-10-16",
    { doneOn: "2026-10-20", doneBy: "emp-015" }),
  act(5, "task", "task", "Call the client about the card renewal",
    "renewal", "ren-s1", "emp-012", "2026-10-27", "2026-10-11",
    { origin: "renewal" }),
  act(6, "note", "note", "Client prefers morning calls", "opportunity",
    "opp-s6", "emp-015", null, "2026-10-08"),
  act(7, "task", "task", "Follow up quotation Q-S01", "quote",
    "quote-s1", "emp-014", "2026-10-17", "2026-10-17",
    { origin: "nudge", doneOn: "2026-10-17", doneBy: "emp-014" }),
];

const att = (n: number, kind: string, name: string,
  recordKind: CrmRecordKind, recordId: string, by: string,
  on: string): CrmAttachment => ({ id: `att-s${n}`, kind, name,
  recordKind, recordId, by, on });

export const SEED_ATTACHMENTS: readonly CrmAttachment[] = [
  att(1, "application-form", "Application form, Marsa Fresh Foods.pdf",
    "opportunity", "opp-s1", "emp-014", "2026-09-02"),
  att(2, "identity-seen", "Identity papers seen, Marsa Fresh Foods.pdf",
    "opportunity", "opp-s1", "emp-014", "2026-09-02"),
  att(3, "salary-letter", "Salary letter, Marsa Fresh Foods.pdf",
    "opportunity", "opp-s1", "emp-014", "2026-09-18"),
  att(4, "application-form", "Application form, Noor Dental.pdf",
    "opportunity", "opp-s2", "emp-012", "2026-10-05"),
  att(5, "identity-seen", "Identity papers seen, Noor Dental.pdf",
    "opportunity", "opp-s2", "emp-012", "2026-10-05"),
  att(6, "signed-offer", "Signed offer, Noor Dental card.pdf",
    "opportunity", "opp-s7", "emp-012", "2025-11-10"),
  att(7, "signed-offer", "Signed offer, Noor Dental card.pdf",
    "renewal", "ren-s1", "emp-012", "2026-10-11"),
  att(8, "signed-offer", "Signed offer, Falcon Crest savings plan.pdf",
    "opportunity", "opp-s9", "emp-014", "2025-12-12"),
  att(9, "signed-offer", "Signed offer, Marsa Fresh Foods payroll.pdf",
    "opportunity", "opp-s10", "emp-014", "2026-10-08"),
];

const ev = (n: number, recordKind: CrmRecordKind, recordId: string,
  on: string, by: string, kind: string, text: string): CrmEvent => ({
  id: `ev-s${String(n).padStart(2, "0")}`, recordKind, recordId, on, by,
  kind, text });

export const SEED_EVENTS: readonly CrmEvent[] = [
  ev(1, "lead", "lead-s01", "2026-08-05", "emp-014", "created",
    "Marsa Fresh Foods LLC"),
  ev(2, "lead", "lead-s01", "2026-08-12", "emp-014", "converted",
    "opp-s1"),
  ev(3, "opportunity", "opp-s1", "2026-08-12", "emp-014", "created",
    "new"),
  ev(4, "opportunity", "opp-s1", "2026-10-02", "emp-014", "moved",
    "under-review"),
  ev(5, "quote", "quote-s1", "2026-10-01", "emp-014", "created", "Q-S01"),
  ev(6, "quote", "quote-s1", "2026-10-12", "emp-014", "revised", "2"),
  ev(7, "quote", "quote-s1", "2026-10-13", "emp-011", "signed-off",
    "Q-S01"),
  ev(8, "quote", "quote-s1", "2026-10-14", "emp-014", "sent", "Q-S01"),
  ev(9, "opportunity", "opp-s2", "2026-10-05", "emp-012", "moved",
    "application"),
  ev(10, "quote", "quote-s2", "2026-10-26", "emp-012", "submitted",
    "Q-S02"),
  ev(11, "opportunity", "opp-s7", "2025-11-10", "emp-012", "won",
    "won"),
  ev(12, "renewal", "ren-s1", "2025-11-10", "emp-012", "created",
    "2026-11-10"),
  ev(16, "renewal", "ren-s2", "2025-12-12", "emp-014", "created",
    "2026-12-12"),
  ev(13, "opportunity", "opp-s8", "2026-09-14", "emp-013", "lost",
    "other-bank"),
  ev(14, "lead", "lead-s05", "2026-09-30", "emp-011", "state",
    "disqualified"),
  ev(15, "opportunity", "opp-s4", "2026-10-20", "emp-015", "done",
    "Call about the company cards"),
  ev(17, "quote", "quote-s1", "2026-10-17", "emp-014", "nudged",
    "2026-10-17"),
  ev(18, "quote", "quote-s3", "2025-10-28", "emp-012", "created",
    "Q-S03"),
  ev(19, "quote", "quote-s3", "2025-10-28", "emp-012", "submitted",
    "Q-S03"),
  ev(20, "quote", "quote-s3", "2025-10-29", "emp-011", "signed-off",
    "Q-S03"),
  ev(21, "quote", "quote-s3", "2025-11-03", "emp-012", "sent", "Q-S03"),
  ev(22, "quote", "quote-s3", "2025-11-07", "emp-012", "accepted",
    "Q-S03"),
  ev(23, "opportunity", "opp-s9", "2025-12-12", "emp-014", "won",
    "won"),
  ev(24, "opportunity", "opp-s10", "2026-09-14", "emp-014", "created",
    "new"),
  ev(25, "opportunity", "opp-s10", "2026-10-08", "emp-014", "won",
    "won"),
];
