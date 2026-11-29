import type { GlossaryTerm, TermSource } from "./types";

/**
 * The Arabic glossary (LEDGER 24u). Every `sourced` entry quotes the
 * official Arabic text read on 29 Nov 2026. The government hosts are
 * blocked for direct fetches in the build environment, so each page
 * was opened through a scraping service (Firecrawl, direct-quote
 * mode) that returns the page text; the quotes below are copied from
 * those answers. Re-open the URL to re-check one. Nothing here is a
 * legal opinion, and a model's reading of Arabic is not a native
 * review (24t, 24u): the product never labels Arabic "reviewed".
 */

const DL = "Federal Decree-Law 33/2021 (labour relations), Arabic text";
const DL_URL = "https://uaelegislation.gov.ae/ar/legislations/1541";
const ER = "Cabinet Resolution 1/2022 (Executive Regulation), Arabic text";
const ER_URL = "https://uaelegislation.gov.ae/ar/legislations/1547";
const VAT = "Cabinet Decision, Executive Regulation of the VAT " +
  "Decree-Law, Arabic text";
const VAT_URL = "https://uaelegislation.gov.ae/ar/legislations/1226";
const GPSSA = "Federal Decree-Law on Pensions and Social Security " +
  "(57/2023), Arabic text";
const GPSSA_URL = "https://uaelegislation.gov.ae/ar/legislations/2254";

const dl = (where: string, quote: string): TermSource =>
  ({ text: DL, where, url: DL_URL, quote });
const er = (where: string, quote: string): TermSource =>
  ({ text: ER, where, url: ER_URL, quote });
const vat = (quote: string): TermSource => ({ text: VAT, url: VAT_URL,
  where: "definitions article (the extract did not show its number)",
  quote });
const gpssa = (where: string, quote: string): TermSource =>
  ({ text: GPSSA, where, url: GPSSA_URL, quote });

const PAY: readonly GlossaryTerm[] = [
  { id: "basic-salary", en: "Basic salary", category: "pay",
    status: "sourced", ar: "الأجر الأساسي",
    sources: [dl("Art 1, definitions",
      "الأجر الأساسي: الأجر الذي ينص عليه عقد العمل، والذي يُعطى " +
      "للعامل لقاء عمله بموجب عقد العمل")],
    note: "The law says أجر (wage) where the catalogue says راتب " +
      "(salary). Use أجر for the legal term; راتب is the everyday " +
      "word and also the GPSSA word (see salary)." },
  { id: "wage", en: "Wage (basic salary plus allowances)", category: "pay",
    status: "sourced", ar: "الأجر",
    sources: [dl("Art 1, definitions",
      "الأجر: الأجر الأساسي، مُضافًا إليه البدلات النقدية والمزايا " +
      "العينية التي تتقرر للعامل بموجب عقد العمل أو هذا المرسوم بقانون")] },
  { id: "allowances", en: "Allowances", category: "pay",
    status: "sourced", ar: "البدلات",
    sources: [dl("Art 1, definition of الأجر",
      "مُضافًا إليه البدلات النقدية والمزايا العينية التي تتقرر " +
      "للعامل بموجب عقد العمل")] },
  { id: "deductions", en: "Deductions from pay", category: "pay",
    status: "sourced", ar: "الاقتطاع أو الخصم",
    sources: [dl("Art 25, heading",
      "المادة (25) حالات الاقتطاع أو الخصم من أجر العامل")] },
  { id: "end-of-service-gratuity", en: "End of service gratuity",
    category: "pay", status: "sourced", ar: "مكافأة نهاية الخدمة",
    sources: [dl("Art 51(2)",
      "يستحق العامل الأجنبي الذي يعمل وفق نمط العمل بالدوام الكامل، " +
      "والذي أكمل سنة أو أكثر في الخدمة المستمرة مكافأة نهاية الخدمة " +
      "عند انتهاء خدمته، تحسب وفق الأجر الأساسي")],
    note: "Gratuity and end of service benefit are one Arabic term." },
  { id: "end-of-service", en: "End of service", category: "pay",
    status: "sourced", ar: "نهاية الخدمة",
    sources: [dl("Art 51, heading",
      "المادة (51) مكافأة نهاية الخدمة للعاملين بنمط الدوام الكامل")] },
  { id: "salary", en: "Salary", category: "pay", status: "sourced",
    ar: "الراتب",
    sources: [gpssa("Art 1, definition of راتب حساب الإشتراك",
      "راتب حساب الإشتراك: الراتب الذي تُؤدى على أساسه حصة صاحب " +
      "العمل وحصة المُؤمَّن عليه في الإشتراكات للهيئة")],
    note: "The labour law's own word is أجر (wage)." },
  { id: "wps", en: "Wage Protection System (WPS)", category: "pay",
    status: "sourced", ar: "نظام حماية الأجور",
    sources: [er("Art 16(1)(b)",
      "يتعين على جميع المنشآت المسجلة في الوزارة سداد أجور العاملين " +
      "لديها في تاريخ استحقاقها من خلال نظام حماية الأجور أو أية " +
      "أنظمة أخرى معتمدة لدى الوزارة")],
    note: "Shown only to a tenant on the WPS route (register SP01). " +
      "The same sentence uses معتمدة for 'approved' systems: that is " +
      "the text's word, not ours; the product never uses it for a " +
      "decision." },
  { id: "minimum-wage", en: "Minimum wage", category: "pay",
    status: "sourced", ar: "الحد الأدنى للأجور",
    sources: [dl("Art 27, heading",
      "المادة (27) الحد الأدنى للأجور")] },
  { id: "overtime", en: "Overtime", category: "pay", status: "sourced",
    ar: "ساعات العمل الإضافية",
    sources: [dl("Art 19, heading",
      "المادة (19) ساعات العمل الإضافية")] },
  { id: "probation", en: "Probation", category: "pay",
    status: "sourced", ar: "فترة التجربة",
    sources: [dl("Art 1, definitions",
      "فترة التجربة: المدة التي قد يشترطها صاحب العمل، والتي تمكن " +
      "صاحب العمل من تقييم أداء العامل")] },
  { id: "notice-period", en: "Notice period", category: "pay",
    status: "sourced", ar: "مدة الإنذار",
    sources: [dl("Art 1, definitions",
      "مدة الإنذار: فترة الإشعار المحددة في عقد العمل، والتي تتطلب " +
      "من طرفي العقد الالتزام بها في حالة رغبة أي منهما إنهاء عقد " +
      "العمل")] },
  { id: "employment-contract", en: "Employment contract",
    category: "pay", status: "sourced", ar: "عقد العمل",
    sources: [dl("Art 8, heading", "المادة (8) عقد العمل")] },
  { id: "employer", en: "Employer", category: "pay", status: "sourced",
    ar: "صاحب العمل",
    sources: [dl("Art 13, heading",
      "المادة (13) التزامات صاحب العمل")] },
  { id: "worker", en: "Worker", category: "pay", status: "sourced",
    ar: "العامل",
    sources: [dl("Art 16, heading", "المادة (16) التزامات العامل")] },
  { id: "working-hours", en: "Working hours", category: "pay",
    status: "sourced", ar: "ساعات العمل",
    sources: [dl("Art 17, heading", "المادة (17) ساعات العمل")] },
  { id: "weekly-rest", en: "Weekly rest", category: "pay",
    status: "sourced", ar: "الراحة الأسبوعية",
    sources: [dl("Art 21, heading", "المادة (21) الراحة الأسبوعية")] },
  { id: "public-holidays", en: "Public holidays", category: "leave",
    status: "sourced", ar: "العطلات الرسمية",
    sources: [dl("Art 28, heading",
      "المادة (28) العطلات الرسمية وتشغيل العامل فيها")] },
  { id: "payslip", en: "Payslip", category: "pay", status: "unverified",
    ar: null, catalogueToday: "قسيمة الراتب", sources: [],
    note: "No official Arabic text opened for this word." },
  { id: "pay-run", en: "Pay run", category: "pay", status: "unverified",
    ar: null, sources: [], note: "Product term; no official text." },
  { id: "salary-file", en: "Salary file", category: "pay",
    status: "unverified", ar: null, catalogueToday: "ملف الرواتب",
    sources: [], note: "No official Arabic text opened." },
  { id: "sif", en: "SIF (salary information file)", category: "pay",
    status: "unverified", ar: null, sources: [],
    note: "Kept as the Latin acronym. Shown only on the WPS route." },
  { id: "salary-certificate", en: "Salary certificate", category: "pay",
    status: "unverified", ar: null, sources: [],
    note: "No official Arabic text opened." },
  { id: "resignation", en: "Resignation", category: "pay",
    status: "unverified", ar: null, sources: [],
    note: "The text was not searched for this word." },
];

const LEAVE: readonly GlossaryTerm[] = [
  { id: "annual-leave", en: "Annual leave", category: "leave",
    status: "sourced", ar: "الإجازة السنوية",
    sources: [dl("Art 29, heading", "المادة (29) الإجازة السنوية"),
      dl("Art 29(1)", "يستحق العامل إجازة سنوية بأجر كامل لا تقل عن")] },
  { id: "sick-leave", en: "Sick leave", category: "leave",
    status: "sourced", ar: "الإجازة المرضية",
    sources: [dl("Art 31, heading", "المادة (31) الإجازة المرضية"),
      dl("Art 31(3)",
      "للعامل بعد انتهاء فترة التجربة، إجازة مرضية لا تزيد مدتها على " +
      "(90) تسعين يومًا متصلة أو متقطعة عن كل سنة")] },
  { id: "maternity-leave", en: "Maternity leave", category: "leave",
    status: "sourced", ar: "إجازة الوضع",
    sources: [dl("Art 30, heading", "المادة (30) إجازة الوضع"),
      dl("Art 30(1)", "تستحق العاملة إجازة وضع مدتها (60) ستين يومًا")] },
  { id: "parental-leave", en: "Parental leave", category: "leave",
    status: "sourced", ar: "إجازة والدية",
    sources: [dl("Art 32(1)(b)",
      "إجازة والدية لمدة (5) خمسة أيام عمل، للعامل (سواءً الأب أو " +
      "الأم) الذي يرزق بمولود")] },
  { id: "bereavement-leave", en: "Bereavement leave", category: "leave",
    status: "sourced", ar: "إجازة حداد",
    sources: [dl("Art 32(1)(a)",
      "إجازة حداد لمدة (5) خمسة أيام، في حال وفاة الزوج أو الزوجة")] },
  { id: "study-leave", en: "Study leave", category: "leave",
    status: "sourced", ar: "إجازة دراسية",
    sources: [dl("Art 32(2)",
      "يجوز منح العامل إجازة دراسية لمدة (10) عشرة أيام عمل في " +
      "السنة الواحدة")] },
  { id: "unpaid-leave", en: "Unpaid leave", category: "leave",
    status: "sourced", ar: "الإجازة بدون أجر",
    sources: [dl("Art 33, heading", "المادة (33) الإجازة بدون أجر")],
    note: "The catalogue says الإجازة بدون راتب; the text says أجر." },
  { id: "leave-carry-over", en: "Carrying annual leave over",
    category: "leave", status: "sourced", ar: "ترحيل الإجازة السنوية",
    sources: [er("Art 19, heading",
      "المادة (19) ترحيل الإجازة السنوية أو الحصول على بدل نقدي عنها")] },
  { id: "leave-cash-in-lieu", en: "Cash in lieu of leave",
    category: "leave", status: "sourced", ar: "بدلاً نقديًّا",
    sources: [er("Art 19(1)",
      "يجوز للعامل ترحيل ما لا يزيد على نصف الإجازة السنوية للسنة " +
      "التي تليها أو أن يتفق مع صاحب العمل على منحه بدلاً نقديًّا عنها")],
    note: "Copied as printed (accusative, after منحه). The nominative " +
      "form بدل نقدي is the same word; ER Art 19's heading has it." },
];

const LEGAL: readonly GlossaryTerm[] = [
  { id: "mohre", en: "Ministry of Human Resources and Emiratisation",
    category: "body", status: "sourced",
    ar: "وزارة الموارد البشرية والتوطين",
    sources: [er("Art 1, definition of الأنظمة القانونية",
      "الأنظمة القانونية : مجموعة القرارات والأدلة والتعاميم ذات " +
      "الصلة بالعمل في وزارة الموارد البشرية والتوطين.")] },
  { id: "emiratisation", en: "Emiratisation", category: "legal",
    status: "sourced", ar: "التوطين",
    sources: [{ text: "MOHRE news item of 6 Jan 2023, Arabic page",
      where: "page text",
      url: "https://mohre.gov.ae/ar/media-center/news/6/1/2023/" +
        "mohre-applies-financial-contributions-to-companies-failing-" +
        "to-raise-emiratisation-rates-by-2-during-",
      quote: "يأتي ذلك تنفيذا لقرار مجلس الوزراء الذي يقضي برفع نسب " +
        "التوطين بمعدل 2% سنويا من الوظائف المهارية لدى المنشآت التي " +
        "لديها 50 موظفا فأكثر" }] },
  { id: "gpssa", en: "General Pension and Social Security Authority",
    category: "body", status: "sourced",
    ar: "الهيئة العامة للمعاشات والتأمينات الاجتماعية",
    sources: [gpssa("Art 1, definition of الهيئة",
      "الهيئة: الهيئة العامة للمعاشات والتأمينات الاجتماعية.")] },
  { id: "pension-insured", en: "Insured person (pension)",
    category: "legal", status: "sourced", ar: "المُؤمَّن عليه",
    sources: [gpssa("Art 1, definitions",
      "المُؤمَّن عليه: كل شخص مواطن يعمل لدى صاحب عمل تسري عليه " +
      "أحكام هذا المرسوم بقانون.")] },
  { id: "pension-contribution", en: "Pension contribution",
    category: "legal", status: "sourced", ar: "الإشتراك",
    sources: [gpssa("Art 1, definition of راتب حساب الإشتراك",
      "راتب حساب الإشتراك: الراتب الذي تُؤدى على أساسه حصة صاحب " +
      "العمل وحصة المُؤمَّن عليه في الإشتراكات للهيئة")],
    note: "Printed with a hamza under the alef (الإشتراك) in the text." },
  { id: "cbuae", en: "Central Bank of the UAE", category: "body",
    status: "sourced", ar: "مصرف الإمارات العربية المتحدة المركزي",
    sources: [{ text: "CBUAE website, Arabic IBAN page",
      where: "page metadata (twitter:title)",
      url: "https://centralbank.ae/ar/our-operations/" +
        "payments-and-settlements/regulations-and-standards/iban/",
      quote: "مصرف الإمارات العربية المتحدة المركزي | الصفحة الرئيسية" }],
    note: "The name appears in the page's metadata title of the page " +
      "that was opened; the home page itself was not opened." },
];

const FINANCE: readonly GlossaryTerm[] = [
  { id: "iban", en: "IBAN", category: "finance", status: "sourced",
    ar: "رقم الحساب المصرفي الدولي (آيبان)",
    sources: [{ text: "CBUAE website, Arabic IBAN page",
      where: "page text",
      url: "https://centralbank.ae/ar/our-operations/" +
        "payments-and-settlements/regulations-and-standards/iban/",
      quote: "يتألف رقم الحساب المصرفي الدولي (آيبان) من 3 مكونات هي – " +
        "رمز البلد، ورقم التحقق، ورقم الحساب المصرفي الأساسي." }],
    note: "Short form in tight places: آيبان (the page's own short " +
      "form, as the catalogue uses today)." },
  { id: "vat", en: "VAT (value added tax)", category: "finance",
    status: "sourced", ar: "ضريبة القيمة المضافة",
    sources: [vat("ضريبة القيمة المضافة: ضريبة تفرض على استيراد " +
      "وتوريد السلع والخدمات في كل مرحلة من مراحل الانتاج والتوزيع")] },
  { id: "tax-invoice", en: "Tax invoice", category: "finance",
    status: "sourced", ar: "الفاتورة الضريبية",
    sources: [vat("الفاتورة الضريبية: مستند خطي أو إلكتروني يسجل فيها " +
      "حصول أي توريد خاضع للضريبة وتفاصيله.")] },
  { id: "credit-note", en: "Credit note (tax)", category: "finance",
    status: "sourced", ar: "الإشعار الدائن الضريبي",
    sources: [vat("الإشعار الدائن الضريبي: مستند خطي أو إلكتروني " +
      "يسجل فيه حصول أي تعديل لتخفيض أو إلغاء توريد خاضع للضريبة " +
      "وتفاصيله.")] },
  { id: "taxable-person", en: "Taxable person", category: "finance",
    status: "sourced", ar: "الخاضع للضريبة",
    sources: [vat("الخاضع للضريبة: كل شخص مسجل أو ملزم بالتسجيل " +
      "لغايات الضريبة بموجب المرسوم بقانون.")] },
  { id: "trn", en: "Tax registration number (TRN)", category: "finance",
    status: "unverified", ar: null, sources: [],
    note: "No official Arabic text opened for this word." },
];

/**
 * The decision verbs. Product choices, not terms of a text: the
 * official texts use اعتماد and موافقة for "approval", and the product
 * never says "approved" (LEDGER, copy rules). A person signs off,
 * books or declines; nobody "approves".
 */
const APPROVAL_WORDS: readonly string[] = ["اعتماد", "اعتمد", "معتمد",
  "موافقة", "وافق", "مصادق عليه", "تصديق"];

const DECISION: readonly GlossaryTerm[] = [
  { id: "sign-off", en: "Sign off", category: "decision",
    status: "product-decision", ar: "توقيع", sources: [],
    avoid: APPROVAL_WORDS,
    note: "Verb: وقّع على; noun: التوقيع; 'signed off by X': وقّعه X. " +
      "Pay runs, exits, offers, timesheets. The catalogue already " +
      "uses this word (payrun.approve), so it is kept. Note that " +
      "توقيع is also a handwritten signature: copy must not suggest " +
      "an e-signature with legal effect." },
  { id: "book", en: "Book (a leave request)", category: "decision",
    status: "product-decision", ar: "حجز", sources: [],
    avoid: APPROVAL_WORDS,
    note: "Leave only: 'booked' is محجوزة, 'booked by X' is حجزها X, " +
      "as in the catalogue today. Never use it for pay: حجز on a " +
      "salary reads as an attachment (seizure) of pay. If a reviewer " +
      "finds حجز unnatural, the fallback is تسجيل الإجازة, never " +
      "اعتماد or موافقة." },
  { id: "decline", en: "Decline", category: "decision",
    status: "product-decision", ar: "رفض", sources: [],
    avoid: [...APPROVAL_WORDS, "عدم الموافقة"],
    note: "'Declined' is مرفوضة; 'declined by X' is رفضها X." },
  { id: "send-back", en: "Send back (a pay run)", category: "decision",
    status: "product-decision", ar: "إعادة", sources: [],
    avoid: APPROVAL_WORDS,
    note: "As in the catalogue today (payrun.declineBtn)." },
  { id: "approver", en: "Approver (who your requests go to)",
    category: "decision", status: "unverified", ar: null, sources: [],
    note: "The English avoids the word where it can. Name the person " +
      "and the role instead of a noun for the function." },
];

export const TERMS: readonly GlossaryTerm[] = [...PAY, ...LEAVE, ...LEGAL,
  ...FINANCE, ...DECISION];
