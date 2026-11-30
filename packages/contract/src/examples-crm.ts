import { CRM_TEMPLATES } from "./crm-templates";

const id = (n: number) => `7c0e0f84-0000-4000-8000-000000000c${
  n.toString(16).padStart(2, "0")}`;
const USER = id(1);
const DAY = "2026-11-30";

const lead = { id: id(2), name: "Gulf Traders", contactName: "Sara",
  email: "sara@example.com", phone: "+971500000000", source: "referral",
  offerType: "card", state: "new", owner: USER, on: DAY, values: {},
  note: "", reason: "", companyId: null, contactId: null, oppId: null };
const company = { id: id(3), name: "Gulf Traders LLC", nameAr: "",
  trn: "", city: "Dubai", owner: USER, on: DAY, customerId: null };
const contact = { id: id(4), name: "Sara", title: "CFO",
  companyId: id(3), email: "sara@example.com", phone: "", owner: USER,
  on: DAY };
const opp = { id: id(5), name: "Gulf Traders cards", companyId: id(3),
  contactId: id(4), leadId: id(2), offerType: "card", stage: "new",
  value: 2_000_000, closeBy: "2027-02-01", owner: USER, on: DAY,
  values: {}, note: "", lostReason: "", closedOn: null, termMonths: 12,
  renewsOppId: null };
const renewal = { id: id(6), oppId: id(5), dueOn: "2027-11-30",
  remindOn: "2027-10-31", state: "open", owner: USER, on: DAY,
  renewalOppId: null };
const activity = { id: id(7), type: "task", kind: "task",
  subject: "Renewal reminder", note: "", recordKind: "renewal",
  recordId: id(6), owner: USER, due: "2027-10-31", doneOn: null,
  doneBy: null, by: USER, on: DAY, origin: "renewal" };
const version = { n: 1, validUntil: "2026-12-30", by: USER, on: DAY,
  note: "", lines: [{ id: id(8), offerType: "card",
    description: "Corporate card", qtyMilli: 10_000, unit: 50_000,
    discountBp: 0 }] };
const totals = { lines: [{ id: id(8), gross: 500_000, discount: 0,
  net: 500_000 }], subtotal: 500_000, discount: 0, net: 500_000,
vat: 25_000, total: 525_000 };
const quote = { id: id(9), ref: "Q-0001", oppId: id(5),
  companyId: id(3), contactId: id(4), current: version, history: [],
  state: "draft", by: USER, on: DAY, submittedBy: null, needs: null,
  decidedBy: null, decidedOn: null, decideReason: "", sentOn: null,
  answeredOn: null, nudges: [], customerId: null, invoiceDraftId: null,
  totals };
const attachment = { id: id(10), kind: "signed-offer", name: "Offer.pdf",
  recordKind: "opportunity", recordId: id(5), by: USER, on: DAY };
const forecastRow = { id: id(5), stage: "new", value: 2_000_000,
  probability: 10, weighted: 200_000 };

export const CRM_EXAMPLES: Readonly<Record<string, unknown>> = {
  CrmLead: lead,
  CrmLeadList: { items: [lead] },
  CrmLeadConverted: { lead: { ...lead, state: "converted",
    companyId: id(3), contactId: id(4), oppId: id(5) }, company, contact,
  opportunity: opp },
  CrmCompany: company,
  CrmCompanyList: { items: [company] },
  CrmContact: contact,
  CrmContactList: { items: [contact] },
  CrmOppList: { items: [opp] },
  CrmOppView: { opportunity: opp, renewal },
  CrmActivity: activity,
  CrmActivityList: { items: [activity] },
  CrmQuoteView: quote,
  CrmQuoteList: { items: [quote] },
  CrmQuoteConverted: { quote: { ...quote, state: "converted",
    customerId: "crm-customer", invoiceDraftId: id(11) },
  customerId: "crm-customer", invoiceDraftId: id(11),
  via: "crm-fallback" },
  CrmNudgeResult: { nudged: true, n: 1, nextOn: "2026-12-07",
    why: "due", channel: "demo-channel", quote },
  CrmForecastView: { byStage: [{ stage: "new", count: 1, value: 2_000_000,
    probability: 10, weighted: 200_000 }], openCount: 1,
  openValue: 2_000_000, weighted: 200_000, wonCount: 0, wonValue: 0,
  lostCount: 0, rows: [forecastRow] },
  CrmRenewalList: { items: [{ renewal, status: "not-due",
    oppName: "Gulf Traders cards" }] },
  CrmWinRateView: { won: 1, lost: 1, open: 2, closed: 2, rateBp: 5000,
    cycleDays: 12 },
  CrmSettingsView: { templateId: "generic", edits: null,
    template: CRM_TEMPLATES[0], shipped: CRM_TEMPLATES.map((t) => ({
      id: t.id, name: t.name })) },
  CrmSeatList: { items: [{ userId: USER, role: "sales_manager",
    via: "membership" }] },
  CrmAttachment: attachment,
  CrmAttachmentList: { items: [attachment] },
  CrmEventList: { items: [{ id: id(12), recordKind: "lead",
    recordId: id(2), on: DAY, by: USER, kind: "lead-created",
    text: "Lead created" }] },
};
