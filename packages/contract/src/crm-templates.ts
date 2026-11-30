import type { CrmTemplate } from "./crm";

/**
 * The shipped CRM templates (LEDGER 24dk). Industry is DATA: each is a
 * constant that passes `CrmTemplate`. Arabic NEEDS NATIVE REVIEW.
 * Required documents are the client's own checklist, never a claim
 * about any rule. All names and amounts are fictional (fils).
 */

type W = { en: string; ar: string };
const w = (en: string, ar: string): W => ({ en, ar });
const AED = 100;

type S = CrmTemplate["stages"][number];
const st = (id: string, en: string, ar: string, probability: number,
  kind: S["kind"], requiredAttachments: string[] = [],
  requiredFields: string[] = []): S => ({
  id, label: w(en, ar), probability, kind, requiredAttachments,
  requiredFields,
});
const list = (rows: [string, string, string][]) =>
  rows.map(([id, en, ar]) => ({ id, label: w(en, ar) }));
const choice = (key: string, en: string, ar: string, required: boolean,
  appliesTo: "lead" | "opportunity" | "both",
  options: [string, string, string][]): CrmTemplate["fields"][number] => ({
  key, label: w(en, ar), type: "choice", required, appliesTo,
  options: options.map(([value, e, a]) => ({ value, label: w(e, a) })),
});
const field = (key: string, en: string, ar: string,
  type: "text" | "number" | "date" | "money", required: boolean,
  appliesTo: "lead" | "opportunity" | "both"):
  CrmTemplate["fields"][number] => ({
  key, label: w(en, ar), type, required, appliesTo, options: [],
});
const offer = (id: string, en: string, ar: string, unitEn: string,
  unitAr: string, termMonths: number | null) => ({
  id, label: w(en, ar), unit: w(unitEn, unitAr), termMonths,
});
const act = (id: string, en: string, ar: string,
  kind: "call" | "meeting" | "task" | "note") => ({
  id, label: w(en, ar), kind,
});

const sources = list([
  ["referral", "Referral", "إحالة"],
  ["website", "Website", "الموقع الإلكتروني"],
  ["walk-in", "Walk-in", "زيارة مباشرة"],
  ["campaign", "Campaign", "حملة"],
]);

const vocab = {
  lead: w("Lead", "عميل محتمل"), leads: w("Leads", "العملاء المحتملون"),
  opportunity: w("Opportunity", "فرصة"),
  opportunities: w("Opportunities", "الفرص"),
  offer: w("Offer", "عرض"), quote: w("Quotation", "عرض سعر"),
  quotes: w("Quotations", "عروض الأسعار"),
  renewal: w("Renewal", "تجديد"), renewals: w("Renewals", "التجديدات"),
  customer: w("Customer", "عميل"),
};

const baseActs = [
  act("call", "Call", "مكالمة", "call"),
  act("meeting", "Meeting", "اجتماع", "meeting"),
  act("task", "Task", "مهمة", "task"),
  act("note", "Note", "ملاحظة", "note"),
];

const generic: CrmTemplate = {
  id: "generic", version: 1,
  name: w("General sales", "المبيعات العامة"),
  description: w("A simple pipeline for any product or service.",
    "مسار بسيط لأي منتج أو خدمة."),
  vocabulary: vocab,
  stages: [
    st("lead", "Lead", "عميل محتمل", 10, "open"),
    st("qualified", "Qualified", "مؤهل", 30, "open"),
    st("proposal", "Proposal", "عرض مقدم", 50, "open"),
    st("negotiation", "Negotiation", "تفاوض", 70, "open"),
    st("won", "Won", "تم الفوز", 100, "won"),
    st("lost", "Lost", "خسارة", 0, "lost"),
  ],
  fields: [],
  offerTypes: [
    offer("product", "Product", "منتج", "item", "وحدة", null),
    offer("service", "Service", "خدمة", "service", "خدمة", null),
  ],
  attachmentKinds: [],
  leadSources: sources,
  lostReasons: list([
    ["price", "Price too high", "السعر مرتفع"],
    ["competitor", "Chose a competitor", "اختار منافساً"],
    ["no-response", "No response", "لا يوجد رد"],
    ["no-need", "No longer needed", "لم تعد هناك حاجة"],
  ]),
  activityTypes: baseActs,
  renewal: { enabled: false, termMonths: null, remindDaysBefore: 30,
    ownerRole: "account_owner", attachKinds: [], renewalStage: "" },
  nudge: { enabled: true, afterDays: 3, everyDays: 3, max: 3 },
  quote: { validityDays: 30, vatPercent: 5, sendRequires: [],
    tiers: [
      { minTotal: 50_000 * AED, role: "sales_manager" },
      { minTotal: 500_000 * AED, role: "gm" },
    ] },
};

const trading: CrmTemplate = {
  id: "trading", version: 1,
  name: w("Trading and materials", "التجارة ومواد البناء"),
  description: w("Goods and construction materials, quoted by the unit.",
    "بضائع ومواد بناء تُسعَّر بالوحدة."),
  vocabulary: { ...vocab, offer: w("Supply", "توريد") },
  stages: [
    st("enquiry", "Enquiry", "استفسار", 10, "open"),
    st("quoted", "Quoted", "تم التسعير", 30, "open",
      ["specification"]),
    st("site-visit", "Sample or site visit", "عينة أو زيارة موقع", 50,
      "open"),
    st("negotiation", "Negotiation", "تفاوض", 70, "open", [],
      ["delivery-term"]),
    st("order", "Order", "طلب شراء", 90, "open", ["lpo"],
      ["delivery-site", "required-date"]),
    st("won", "Won", "تم الفوز", 100, "won"),
    st("lost", "Lost", "خسارة", 0, "lost"),
  ],
  fields: [
    choice("delivery-term", "Delivery term", "شروط التسليم", false,
      "opportunity", [
        ["ex-works", "Collected from our yard", "استلام من مستودعنا"],
        ["delivered", "Delivered to site", "تسليم إلى الموقع"],
        ["unloaded", "Delivered and unloaded", "تسليم وتفريغ"],
      ]),
    field("delivery-site", "Delivery site", "موقع التسليم", "text", false,
      "opportunity"),
    field("required-date", "Required date", "التاريخ المطلوب", "date",
      false, "opportunity"),
  ],
  offerTypes: [
    offer("cement", "Cement", "إسمنت", "bag", "كيس", null),
    offer("steel", "Steel bars", "حديد تسليح", "tonne", "طن", null),
    offer("blocks", "Blocks and tiles", "طوب وبلاط", "piece", "قطعة",
      null),
    offer("aggregate", "Sand and aggregate", "رمل وحصى", "m3", "متر مكعب",
      null),
    offer("delivery", "Delivery service", "خدمة توصيل", "delivery",
      "توصيلة", null),
    offer("supply-agreement", "Supply agreement", "اتفاقية توريد",
      "agreement", "اتفاقية", 12),
  ],
  attachmentKinds: list([
    ["specification", "Specification sheet", "ورقة المواصفات"],
    ["site-plan", "Site plan", "مخطط الموقع"],
    ["lpo", "Local purchase order from client",
      "أمر شراء محلي من العميل"],
  ]),
  leadSources: sources,
  lostReasons: list([
    ["price", "Price too high", "السعر مرتفع"],
    ["stock", "Could not meet the date", "تعذر الالتزام بالموعد"],
    ["competitor", "Chose another supplier", "اختار مورداً آخر"],
    ["no-response", "No response", "لا يوجد رد"],
  ]),
  activityTypes: [...baseActs,
    act("site-visit", "Site visit", "زيارة موقع", "meeting")],
  renewal: { enabled: true, termMonths: 12, remindDaysBefore: 30,
    ownerRole: "account_owner", attachKinds: ["specification"],
    renewalStage: "" },
  nudge: { enabled: true, afterDays: 3, everyDays: 3, max: 3 },
  quote: { validityDays: 14, vatPercent: 5, sendRequires: [],
    tiers: [
      { minTotal: 100_000 * AED, role: "sales_manager" },
      { minTotal: 1_000_000 * AED, role: "gm" },
    ] },
};

const bank: CrmTemplate = {
  id: "bank-products", version: 1,
  name: w("Bank products desk", "مكتب مبيعات المنتجات المصرفية"),
  description: w("A bank's sales desk for accounts, cards, loans and "
    + "savings.", "مكتب مبيعات المصرف للحسابات والبطاقات والقروض "
    + "والادخار."),
  vocabulary: { ...vocab, offer: w("Product", "منتج"),
    customer: w("Client", "عميل") },
  stages: [
    st("new", "New", "جديد", 10, "open"),
    st("contacted", "Contacted", "تم التواصل", 25, "open"),
    st("meeting", "Meeting", "اجتماع", 45, "open", [], ["salary-band"]),
    st("application", "Application", "طلب مقدم", 65, "open",
      ["application-form", "identity-seen"]),
    st("under-review", "Under review", "قيد المراجعة", 85, "open",
      ["application-form", "identity-seen", "salary-letter"]),
    st("won", "Won", "تم الفوز", 100, "won", ["signed-offer"]),
    st("lost", "Lost", "خسارة", 0, "lost"),
  ],
  fields: [
    choice("salary-band", "Monthly salary band", "شريحة الراتب الشهري",
      false, "both", [
        ["band-a", "Under AED 10,000", "أقل من 10,000 درهم"],
        ["band-b", "AED 10,000 to 25,000", "من 10,000 إلى 25,000 درهم"],
        ["band-c", "Over AED 25,000", "أكثر من 25,000 درهم"],
      ]),
    choice("existing", "Existing customer", "عميل حالي", false, "both", [
      ["yes", "Yes", "نعم"], ["no", "No", "لا"],
    ]),
  ],
  offerTypes: [
    offer("account", "Account", "حساب", "account", "حساب", null),
    offer("card", "Card", "بطاقة", "card", "بطاقة", 12),
    offer("loan", "Loan", "قرض", "facility", "تسهيل", null),
    offer("savings", "Savings", "ادخار", "deposit", "وديعة", 12),
  ],
  attachmentKinds: list([
    ["application-form", "Application form", "نموذج الطلب"],
    ["identity-seen", "Identity papers seen", "أوراق الهوية المطّلع عليها"],
    ["salary-letter", "Salary letter", "خطاب الراتب"],
    ["signed-offer", "Signed offer", "العرض الموقّع"],
  ]),
  leadSources: [...sources,
    list([["branch", "Branch visit", "زيارة فرع"]])[0]!],
  lostReasons: list([
    ["other-bank", "Chose another bank", "اختار مصرفاً آخر"],
    ["not-eligible", "Not eligible under the client's own criteria",
      "غير مستوفٍ لمعايير العميل الخاصة"],
    ["no-response", "No response", "لا يوجد رد"],
  ]),
  activityTypes: baseActs,
  renewal: { enabled: true, termMonths: 12, remindDaysBefore: 30,
    ownerRole: "account_owner", attachKinds: ["signed-offer"],
    renewalStage: "" },
  nudge: { enabled: true, afterDays: 3, everyDays: 3, max: 3 },
  quote: { validityDays: 30, vatPercent: 5, sendRequires: [],
    tiers: [
      { minTotal: 50_000 * AED, role: "sales_manager" },
      { minTotal: 500_000 * AED, role: "gm" },
    ] },
};

const insurance: CrmTemplate = {
  id: "insurance-renewal", version: 1,
  name: w("Insurer sales and renewals", "مبيعات وتجديدات شركة التأمين"),
  description: w("An insurer's own quotes, binding and yearly renewals.",
    "عروض الأسعار والإصدار والتجديدات السنوية لشركة التأمين."),
  vocabulary: { ...vocab, offer: w("Policy", "وثيقة"),
    customer: w("Policyholder", "حامل الوثيقة") },
  stages: [
    st("lead", "Lead", "عميل محتمل", 10, "open"),
    st("quote", "Quote", "عرض سعر", 40, "open", ["proposal-form"],
      ["sum-insured"]),
    st("bind", "Bind", "إصدار", 80, "open", ["proposal-form"],
      ["policy-number"]),
    st("renewal", "Renewal", "تجديد", 90, "open", ["policy-schedule"]),
    st("won", "Won", "تم الفوز", 100, "won", ["policy-schedule"]),
    st("lost", "Lost", "خسارة", 0, "lost"),
  ],
  fields: [
    field("policy-number", "Policy number", "رقم الوثيقة", "text", false,
      "opportunity"),
    field("sum-insured", "Sum insured", "مبلغ التأمين", "money", false,
      "opportunity"),
    field("expiry-date", "Expiry date", "تاريخ الانتهاء", "date", false,
      "opportunity"),
  ],
  offerTypes: [
    offer("motor", "Motor", "مركبات", "policy", "وثيقة", 12),
    offer("property", "Property", "ممتلكات", "policy", "وثيقة", 12),
    offer("marine", "Marine", "بحري", "policy", "وثيقة", 12),
    offer("group-life", "Group life", "حياة جماعي", "policy", "وثيقة",
      12),
  ],
  attachmentKinds: list([
    ["policy-schedule", "Policy schedule", "جدول الوثيقة"],
    ["previous-quote", "Previous quote", "عرض السعر السابق"],
    ["proposal-form", "Proposal form", "نموذج الاقتراح"],
  ]),
  leadSources: sources,
  lostReasons: list([
    ["price", "Premium too high", "القسط مرتفع"],
    ["other-insurer", "Chose another insurer", "اختار شركة أخرى"],
    ["no-response", "No response", "لا يوجد رد"],
    ["cover-ended", "Cover no longer needed", "لم تعد التغطية مطلوبة"],
  ]),
  activityTypes: [...baseActs,
    act("cold-call", "Cold call", "اتصال أولي", "call"),
    act("nudge-follow-up", "Nudge follow-up", "متابعة تذكيرية", "task")],
  renewal: { enabled: true, termMonths: 12, remindDaysBefore: 30,
    ownerRole: "account_owner",
    attachKinds: ["policy-schedule", "previous-quote"],
    renewalStage: "renewal" },
  nudge: { enabled: true, afterDays: 3, everyDays: 4, max: 4 },
  quote: { validityDays: 30, vatPercent: 5, sendRequires: [],
    tiers: [
      { minTotal: 25_000 * AED, role: "sales_manager" },
      { minTotal: 250_000 * AED, role: "gm" },
    ] },
};

export const CRM_TEMPLATES: readonly CrmTemplate[] = [generic, trading,
  bank, insurance];

export const CRM_TEMPLATE_IDS: readonly string[] =
  CRM_TEMPLATES.map((t) => t.id);

export function crmTemplateById(id: string): CrmTemplate | undefined {
  return CRM_TEMPLATES.find((t) => t.id === id);
}
