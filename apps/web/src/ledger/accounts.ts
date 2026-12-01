// NEEDS NATIVE REVIEW: the Arabic account names are authored by Claude,
// not yet confirmed by a native speaker.
import type {
  AccountFact,
  ReportAccountClass,
  ReportAccountType,
} from "@payroll/engine";

/**
 * The chart of accounts the demo ledger posts to: Appendix A of the
 * finance spec (docs/specs/2026-11-29-finance-bookkeeping-appendix.md),
 * the accounts this product's own modules touch. Codes and meanings
 * are the spec's. Names, Arabic names, types, sides and classes are
 * those of the API's starting chart (packages/api/src/ledger/templates/
 * accounts.json), which is the authority: a test reads that file and
 * fails on any drift. The VAT accounts are listed for the chart; the
 * demo posts only to 1415 (held pending) among them.
 *
 * Two bookkeeping modes (spec 1.2). A financial-services client keeps the
 * client's general ledger as the book of record, so cash is the
 * settlement control 1095 and there is no cash account (mode S). A
 * small business with no accounting software uses 1010 (mode B).
 */
export type Mode = "S" | "B";

export interface LedgerAccount {
  code: string;
  name: string;
  nameAr: string;
  type: ReportAccountType;
  normal: "debit" | "credit";
  cls: ReportAccountClass;
  /** Contra: sits against its section (accumulated depreciation). */
  contra?: true;
  /** "S" and "B" only in that mode; left out: both. */
  only?: Mode;
  /** True for the accounts the pay run, file and settlement post to. */
  payroll?: true;
  /** A profile-only account: not on the demo client's chart. */
  profile?: "insurer";
  /** One line: what the account holds. */
  note: string;
  /** A demo-only account (the opening balances' equity line): not on
   * the API's starting chart (ledger-chart-drift names it). */
  demo?: true;
}

const a = (code: string, name: string, nameAr: string,
  type: ReportAccountType, normal: "debit" | "credit",
  cls: ReportAccountClass, note: string,
  more: Partial<LedgerAccount> = {}): LedgerAccount =>
  ({ code, name, nameAr, type, normal, cls, note, ...more });

const PC = "pay-confidential" as const;

export const ACCOUNTS: readonly LedgerAccount[] = [
  a("1010", "Cash account", "البنك", "asset", "debit", "normal",
    "Cash in the company's own account (small-business books only).",
    { only: "B" }),
  a("1090", "Payments released, not yet cleared",
    "مدفوعات صدرت ولم تتم تسويتها", "asset", "credit", "clearing",
    "What has been released for payment and not yet seen on a " +
      "statement. A credit balance is expected; a debit balance " +
      "is an exception.", { payroll: true }),
  a("1095", "Settlement control, client GL",
    "حساب رقابة التسوية في دفتر العميل", "asset", "credit", "clearing",
    "Stands in for cash where the client's own ledger holds " +
      "the cash (the financial-services profiles).",
    { only: "S", payroll: true }),
  a("1110", "Staff loans and advances", "قروض وسلف الموظفين", "asset", "debit",
    PC,
    "Loan instalments taken from pay.", { payroll: true }),
  a("1120", "Prepayments", "مصروفات مدفوعة مقدماً", "asset", "debit", "normal",
    "Paid ahead of the service."),
  a("1130", "Fines and charges to recover from staff",
    "غرامات ورسوم مستحقة على الموظفين", "asset", "debit", PC,
    "Fines taken from pay.", { payroll: true }),
  a("1140", "Commissions to recover", "عمولات مستحقة الاسترداد", "asset",
    "debit", "normal",
    "Commissions paid ahead (insurer profile only).",
    { only: "S", profile: "insurer" }),
  a("1210", "Computer equipment, cost", "معدات تقنية المعلومات، التكلفة",
    "asset", "debit", "normal",
    "Capitalised computer equipment."),
  a("1215", "Computer equipment, accumulated depreciation",
    "معدات تقنية المعلومات، مجمع الإهلاك", "asset", "credit", "normal",
    "Depreciation to date.", { contra: true }),
  a("1220", "Vehicles, cost", "المركبات، التكلفة", "asset", "debit", "normal",
    "Company cars at cost."),
  a("1225", "Vehicles, accumulated depreciation", "المركبات، مجمع الإهلاك",
    "asset", "credit", "normal",
    "Depreciation to date.", { contra: true }),
  a("1230", "Furniture and fittings, cost",
    "الأثاث والتجهيزات، التكلفة", "asset", "debit", "normal",
    "Capitalised furniture and fittings."),
  a("1235", "Furniture and fittings, accumulated depreciation",
    "الأثاث والتجهيزات، مجمع الإهلاك", "asset", "credit", "normal",
    "Depreciation to date.", { contra: true }),
  a("1310", "Trade receivables", "ذمم العملاء المدينة", "asset", "debit",
    "normal", "Sales invoices not yet paid by the customer."),
  a("1320", "Inventory", "المخزون", "asset", "debit", "normal",
    "Stock held, at cost."),
  a("1330", "Card takings, demo terminal clearing",
    "مقبوضات البطاقات، تسوية جهاز العرض", "asset", "debit", "normal",
    "Card takings at the till, held until they are settled."),
  a("1410", "Input VAT, decided", "ضريبة المدخلات، تم تحديدها", "asset",
    "debit", "tax",
    "VAT a person has decided on (books mode only).", { only: "B" }),
  a("1415", "Input VAT, held pending", "ضريبة المدخلات، قيد الانتظار", "asset",
    "debit", "tax",
    "VAT on a document, held until a person decides."),
  a("1420", "Reverse-charge input", "مدخلات الاحتساب العكسي", "asset", "debit",
    "tax",
    "VAT on a reverse-charge purchase (books mode only).", { only: "B" }),
  a("2010", "Trade payables", "ذمم الموردين الدائنة", "liability", "credit",
    "normal",
    "Supplier bills not yet paid."),
  a("2020", "Accrued expenses", "مصروفات مستحقة", "liability", "credit",
    "normal",
    "Expenses incurred and not yet billed."),
  a("2110", "Salaries payable, pay file", "رواتب مستحقة، ملف الرواتب",
    "liability", "credit", PC,
    "Net pay in the pay file, until the file is released.", { payroll: true }),
  a("2115", "Net pay held", "صافي الرواتب المحتجز", "liability", "credit", PC,
    "Net pay held out of the pay file.", { payroll: true }),
  a("2130", "Reimbursements payable", "تعويضات المصروفات المستحقة", "liability",
    "credit", "normal",
    "Expense claims signed off and not yet paid."),
  a("2140", "Social security payable", "اشتراكات التأمينات المستحقة",
    "liability", "credit", "normal",
    "A run total, not a person's pay.", { payroll: true }),
  a("2150", "Other deductions payable", "استقطاعات أخرى مستحقة", "liability",
    "credit", PC,
    "Other amounts taken from pay.", { payroll: true }),
  a("2210", "Gratuity provision", "مخصص مكافأة نهاية الخدمة", "liability",
    "credit", PC,
    "End-of-service gratuity set aside."),
  a("2220", "Leave provision", "مخصص الإجازات", "liability", "credit", PC,
    "Unused leave set aside."),
  a("2230", "Air-ticket provision", "مخصص تذاكر السفر", "liability", "credit",
    PC,
    "Air tickets set aside."),
  a("2310", "Output VAT", "ضريبة المخرجات", "liability", "credit", "tax",
    "VAT charged on sales."),
  a("2320", "Reverse-charge output VAT", "مخرجات الاحتساب العكسي", "liability",
    "credit", "tax",
    "VAT owed on a reverse-charge purchase (books mode only).", { only: "B" }),
  a("2330", "Net VAT payable to the FTA",
    "ضريبة القيمة المضافة المستحقة للهيئة", "liability", "credit", "tax",
    "VAT owed to the tax authority (books mode only).", { only: "B" }),
  a("2410", "Intercompany payable", "ذمم دائنة بين الشركات", "liability",
    "credit", "normal",
    "Owed to a group company."),
  a("2610", "Commissions payable", "عمولات مستحقة الدفع", "liability", "credit",
    "normal",
    "Commissions owed to brokers (insurer profile only).",
    { only: "S", profile: "insurer" }),
  a("3090", "Opening balances, demo", "أرصدة افتتاحية، عرض تجريبي",
    "equity", "credit", "normal",
    "The sample company's balances from before the ledger's window, " +
      "brought in by the demo opening journals. Demo only: not on the " +
      "client's starting chart.", { demo: true }),
  a("4010", "Sales", "المبيعات", "income", "credit", "normal",
    "Sales invoiced, before VAT."),
  a("4910", "Gain on disposal of assets", "أرباح استبعاد الأصول", "income",
    "credit", "normal",
    "Gain when an asset is sold."),
  a("5010", "Salaries", "الرواتب", "expense", "debit", PC,
    "Basic pay, by department.", { payroll: true }),
  a("5020", "Housing and transport", "بدلات السكن والنقل", "expense", "debit",
    PC,
    "Housing and transport allowances.", { payroll: true }),
  a("5030", "Other allowances", "بدلات أخرى", "expense", "debit", PC,
    "Phone and other allowances.", { payroll: true }),
  a("5040", "Overtime", "العمل الإضافي", "expense", "debit", PC,
    "Overtime pay.", { payroll: true }),
  a("5090", "Other pay", "أجور أخرى", "expense", "debit", PC,
    "One-off and other pay.", { payroll: true }),
  a("5110", "Employer social security",
    "اشتراكات التأمينات الاجتماعية على صاحب العمل", "expense", "debit", PC,
    "The employer's share.", { payroll: true }),
  a("5210", "Gratuity", "مكافأة نهاية الخدمة", "expense", "debit", PC,
    "Gratuity paid to leavers.", { payroll: true }),
  a("5220", "Leave", "الإجازات", "expense", "debit", PC,
    "Unused leave paid to leavers.", { payroll: true }),
  a("5230", "Air tickets", "تذاكر السفر", "expense", "debit", PC,
    "Air tickets for staff."),
  a("5310", "Medical insurance", "التأمين الطبي", "expense", "debit", "normal",
    "Cover for staff."),
  a("5330", "Medical, paid by staff", "تكاليف طبية يدفعها الموظفون", "expense",
    "debit", "normal",
    "Medical bills a person paid and claimed."),
  a("5410", "Visa and ID costs", "تكاليف التأشيرات والهوية", "expense", "debit",
    "normal",
    "Visas and cards."),
  a("5420", "Recruitment", "الاستقطاب والتوظيف", "expense", "debit", "normal",
    "Agency and advert costs."),
  a("5430", "Training", "التدريب", "expense", "debit", "normal",
    "Courses and fees."),
  a("5510", "Cost of goods sold", "تكلفة البضاعة المباعة", "expense",
    "debit", "normal", "Cost of the stock sold."),
  a("5520", "Stock written off", "مخزون مشطوب", "expense", "debit",
    "normal", "Stock lost, damaged or counted short."),
  a("6110", "Computer equipment expensed",
    "معدات تقنية المعلومات المحملة على المصروف", "expense", "debit", "normal",
    "Small computer purchases written off."),
  a("6120", "Software", "البرمجيات", "expense", "debit", "normal",
    "Subscriptions and licences."),
  a("6130", "Depreciation", "الإهلاك", "expense", "debit", "normal",
    "Month-end depreciation."),
  a("6140", "Loss on disposal of assets", "خسائر استبعاد الأصول", "expense",
    "debit", "normal",
    "Loss when an asset is sold."),
  a("6210", "Fuel", "الوقود", "expense", "debit", "normal",
    "Company car fuel."),
  a("6220", "Salik and tolls", "سالك ورسوم الطرق", "expense", "debit", "normal",
    "Tolls."),
  a("6230", "Traffic fines (non-deductible)",
    "المخالفات المرورية (غير قابلة للخصم)", "expense", "debit", "normal",
    "Not deductible."),
  a("6240", "Vehicle insurance", "تأمين المركبات", "expense", "debit", "normal",
    "Cover for company cars."),
  a("6250", "Parking", "مواقف السيارات", "expense", "debit", "normal",
    "Parking on business trips."),
  a("6260", "Mileage allowance", "بدل المسافة", "expense", "debit", "normal",
    "Mileage in a person's own vehicle, at the company rate."),
  a("6310", "Account charges", "الرسوم البنكية", "expense", "debit", "normal",
    "Charges taken from the account."),
  a("6320", "Cash over and short", "زيادة ونقص الصندوق", "expense",
    "debit", "normal",
    "The difference between the cash counted and the cash expected."),
  a("6410", "Government and PRO fees", "الرسوم الحكومية ورسوم المعقّب",
    "expense", "debit", "normal",
    "Fees at cost."),
  a("6420", "Professional and agent fees", "الأتعاب المهنية وأتعاب الوكلاء",
    "expense", "debit", "normal",
    "Agents and advisers."),
  a("6510", "Entertainment (non-staff)", "الضيافة (لغير الموظفين)", "expense",
    "debit", "normal",
    "Guests and clients."),
  a("6520", "Gifts to non-staff", "الهدايا لغير الموظفين", "expense", "debit",
    "normal",
    "Gifts to clients and suppliers."),
  a("6530", "Staff welfare and events", "رعاية الموظفين وفعالياتهم", "expense",
    "debit", "normal",
    "Refreshments and events for staff."),
  a("6540", "Memberships and licences", "العضويات والتراخيص", "expense",
    "debit", "normal",
    "Memberships and licences."),
  a("6550", "Postage and courier", "البريد والشحن", "expense", "debit",
    "normal",
    "Postage and courier."),
  a("6610", "Business travel, flights", "سفر العمل، الطيران", "expense",
    "debit", "normal",
    "Flights on business trips."),
  a("6620", "Business travel, hotels", "سفر العمل، الفنادق", "expense", "debit",
    "normal",
    "Hotels on business trips."),
  a("6630", "Local transport and taxis", "النقل المحلي وسيارات الأجرة",
    "expense", "debit", "normal",
    "Taxis and local transport."),
  a("6640", "Meals and subsistence", "الوجبات والإعاشة", "expense", "debit",
    "normal",
    "Meals on business days."),
  a("6650", "Per diem allowances", "بدلات السفر اليومية", "expense", "debit",
    "normal",
    "Daily allowance on a business trip, at the company rate."),
  a("6660", "Telephone and internet", "الهاتف والإنترنت", "expense", "debit",
    "normal",
    "Mobile, data and internet."),
  a("6670", "Office supplies", "مستلزمات المكاتب", "expense", "debit", "normal",
    "Stationery and small supplies."),
  a("6690", "Other claims, for review", "مطالبات أخرى قيد المراجعة", "expense",
    "debit", "normal",
    "A claim with no account chosen: held for review."),
  a("6710", "Commission expense", "مصروف العمولات", "expense", "debit",
    "normal",
    "Commission expense (insurer profile only).",
    { only: "S", profile: "insurer" }),
  a("6720", "Broker fees", "أتعاب الوسطاء", "expense", "debit", "normal",
    "Broker fees (insurer profile only).", { only: "S", profile: "insurer" }),
  a("6730", "Commission clawbacks", "استردادات العمولات", "expense", "debit",
    "normal",
    "Commission clawbacks (insurer profile only).",
    { only: "S", profile: "insurer" }),
  a("6990", "Exchange differences", "فروقات أسعار الصرف", "expense", "debit",
    "normal",
    "Currency gains and losses."),
  a("8010", "Corporate tax expense", "مصروف ضريبة الشركات", "expense",
    "debit", "normal",
    "Corporate tax provided for the tax period (books mode only).",
    { only: "B" }),
];

const BY_CODE: ReadonlyMap<string, LedgerAccount> = new Map(
  ACCOUNTS.map((x) => [x.code, x]));

export const accountOf = (code: string): LedgerAccount | undefined =>
  BY_CODE.get(code);

/**
 * The accounts open in a mode (S has no 1010, B has no 1095). An
 * insurer-profile account is not on this client's chart.
 */
export const accountsFor = (mode: Mode): LedgerAccount[] =>
  ACCOUNTS.filter((x) => x.profile === undefined &&
    (x.only === undefined || x.only === mode));

/** The engine's facts about the open accounts (for the reports). */
export function factsOf(mode: Mode): AccountFact[] {
  return accountsFor(mode).map((x) => ({ code: x.code, name: x.name,
    nameAr: x.nameAr, type: x.type, accountClass: x.cls,
    normalSide: x.normal, contra: x.contra === true,
    wrongSide: x.code === "1090" ? "block-close" : "show" }));
}

/** The equity line of the demo opening journals (ledger/books.ts). */
export const OPENING_EQUITY = "3090";

/** The cash side of the clearing: account 1010 in B, 1095 in S. */
export const cashAccount = (mode: Mode): string =>
  mode === "B" ? "1010" : "1095";

/** The pay-confidential codes (the spec's one list, Appendix A). */
export const PAY_ACCOUNTS: readonly string[] = ACCOUNTS
  .filter((x) => x.cls === PC).map((x) => x.code);
