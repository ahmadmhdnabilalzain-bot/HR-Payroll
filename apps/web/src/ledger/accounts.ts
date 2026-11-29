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
 * are the spec's. No VAT account is added to what the spec lists, and
 * none is posted to by the demo.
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
  /** One line: what the account holds. */
  note: string;
}

const a = (code: string, name: string, nameAr: string,
  type: ReportAccountType, normal: "debit" | "credit",
  cls: ReportAccountClass, note: string,
  more: Partial<LedgerAccount> = {}): LedgerAccount =>
  ({ code, name, nameAr, type, normal, cls, note, ...more });

const PC = "pay-confidential" as const;

export const ACCOUNTS: readonly LedgerAccount[] = [
  a("1010", "Cash account", "البنك", "asset", "debit", "normal",
    "Cash in the company's own account (small-business books " +
      "only).", { only: "B" }),
  a("1090", "Payments released, not yet cleared",
    "مدفوعات صادرة لم تُسوَّ بعد", "asset", "credit", "clearing",
    "What has been released for payment and not yet seen on a " +
      "statement. A credit balance is expected; a debit balance is " +
      "an exception.", { payroll: true }),
  a("1095", "Settlement control, client ledger",
    "حساب التسوية، دفتر العميل", "asset", "credit", "clearing",
    "Stands in for cash where the client's own ledger holds the " +
      "cash (the financial-services profiles).", { only: "S", payroll: true }),
  a("1110", "Staff loans and advances", "قروض وسلف الموظفين", "asset",
    "debit", PC, "Loan instalments taken from pay.", { payroll: true }),
  a("1120", "Prepayments", "مدفوعات مقدمة", "asset", "debit", "normal",
    "Paid ahead of the service."),
  a("1130", "Fines and charges to recover from staff",
    "غرامات ورسوم مستحقة على الموظفين", "asset", "debit", PC,
    "Fines taken from pay.", { payroll: true }),
  a("1210", "Computer equipment, cost", "معدات تقنية، التكلفة", "asset",
    "debit", "normal", "Capitalised computer equipment."),
  a("1215", "Computer equipment, accumulated depreciation",
    "معدات تقنية، مجمع الإهلاك", "asset", "credit", "normal",
    "Depreciation to date.", { contra: true }),
  a("1220", "Vehicles, cost", "مركبات، التكلفة", "asset", "debit",
    "normal", "Company cars at cost."),
  a("1225", "Vehicles, accumulated depreciation",
    "مركبات، مجمع الإهلاك", "asset", "credit", "normal",
    "Depreciation to date.", { contra: true }),
  a("1415", "Input VAT, held pending", "ضريبة مدخلات معلقة", "asset",
    "debit", "tax", "VAT on a document, held until a person decides."),
  a("2010", "Trade payables", "ذمم دائنة تجارية", "liability",
    "credit", "normal", "Supplier bills not yet paid."),
  a("2020", "Accrued expenses", "مصروفات مستحقة", "liability",
    "credit", "normal", "Expenses incurred and not yet billed."),
  a("2110", "Salaries payable, pay file",
    "رواتب مستحقة، ملف الرواتب", "liability", "credit", PC,
    "Net pay in the pay file, until the file is released.",
    { payroll: true }),
  a("2115", "Net pay held", "صافي رواتب محجوزة", "liability", "credit",
    PC, "Net pay held out of the pay file.", { payroll: true }),
  a("2130", "Reimbursements payable", "تعويضات مستحقة", "liability",
    "credit", "normal", "Expense claims signed off and not yet paid."),
  a("2140", "Social security payable", "ضمان اجتماعي مستحق",
    "liability", "credit", "normal", "A run total, not a person's pay.",
    { payroll: true }),
  a("2150", "Other deductions payable", "استقطاعات أخرى مستحقة",
    "liability", "credit", PC, "Other amounts taken from pay.",
    { payroll: true }),
  a("2210", "Gratuity provision", "مخصص مكافأة نهاية الخدمة",
    "liability", "credit", PC, "End-of-service gratuity set aside."),
  a("2220", "Leave provision", "مخصص الإجازات", "liability", "credit",
    PC, "Unused leave set aside."),
  a("2230", "Air-ticket provision", "مخصص تذاكر السفر", "liability",
    "credit", PC, "Air tickets set aside."),
  a("2410", "Intercompany payable", "ذمم دائنة بين الشركات",
    "liability", "credit", "normal", "Owed to a group company."),
  a("4910", "Gain on disposal of assets", "ربح استبعاد أصول", "income",
    "credit", "normal", "Gain when an asset is sold."),
  a("5010", "Salaries", "الرواتب", "expense", "debit", PC,
    "Basic pay, by department.", { payroll: true }),
  a("5020", "Housing and transport", "السكن والمواصلات", "expense",
    "debit", PC, "Housing and transport allowances.",
    { payroll: true }),
  a("5030", "Other allowances", "بدلات أخرى", "expense", "debit", PC,
    "Phone and other allowances.", { payroll: true }),
  a("5040", "Overtime", "العمل الإضافي", "expense", "debit", PC,
    "Overtime pay.", { payroll: true }),
  a("5090", "Other pay", "أجور أخرى", "expense", "debit", PC,
    "One-off and other pay.", { payroll: true }),
  a("5110", "Employer social security", "ضمان اجتماعي على صاحب العمل",
    "expense", "debit", PC, "The employer's share.", { payroll: true }),
  a("5210", "Gratuity", "مكافأة نهاية الخدمة", "expense", "debit", PC,
    "Gratuity paid to leavers.", { payroll: true }),
  a("5220", "Leave", "الإجازات", "expense", "debit", PC,
    "Unused leave paid to leavers.", { payroll: true }),
  a("5230", "Air tickets", "تذاكر السفر", "expense", "debit", PC,
    "Air tickets for staff."),
  a("5310", "Medical insurance", "التأمين الطبي", "expense", "debit",
    "normal", "Cover for staff."),
  a("5410", "Visa and ID costs", "تكاليف التأشيرات والهوية", "expense",
    "debit", "normal", "Visas and cards."),
  a("5420", "Recruitment", "التوظيف", "expense", "debit", "normal",
    "Agency and advert costs."),
  a("5430", "Training", "التدريب", "expense", "debit", "normal",
    "Courses and fees."),
  a("6110", "Computer equipment expensed", "معدات تقنية مصروفة", "expense",
    "debit", "normal", "Small computer purchases written off."),
  a("6120", "Software", "البرمجيات", "expense", "debit", "normal",
    "Subscriptions and licences."),
  a("6130", "Depreciation", "الإهلاك", "expense", "debit", "normal",
    "Month-end depreciation."),
  a("6140", "Loss on disposal of assets", "خسارة استبعاد أصول",
    "expense", "debit", "normal", "Loss when an asset is sold."),
  a("6210", "Fuel", "الوقود", "expense", "debit", "normal",
    "Company car fuel."),
  a("6220", "Salik and tolls", "سالك والرسوم", "expense", "debit",
    "normal", "Tolls."),
  a("6230", "Traffic fines", "مخالفات المرور", "expense", "debit",
    "normal", "Not deductible."),
  a("6240", "Vehicle insurance", "تأمين المركبات", "expense", "debit",
    "normal", "Cover for company cars."),
  a("6310", "Account charges", "رسوم بنكية", "expense", "debit", "normal",
    "Charges taken from the account."),
  a("6410", "Government and PRO fees", "رسوم حكومية ورسوم المعقب",
    "expense", "debit", "normal", "Fees at cost."),
  a("6420", "Professional and agent fees", "أتعاب مهنية وأتعاب وكلاء",
    "expense", "debit", "normal", "Agents and advisers."),
  a("6510", "Entertainment, non-staff", "ضيافة لغير الموظفين",
    "expense", "debit", "normal", "Guests and clients."),
  a("6990", "Exchange differences", "فروقات العملة", "expense",
    "debit", "normal", "Currency gains and losses."),
];

const BY_CODE: ReadonlyMap<string, LedgerAccount> = new Map(
  ACCOUNTS.map((x) => [x.code, x]));

export const accountOf = (code: string): LedgerAccount | undefined =>
  BY_CODE.get(code);

/** The accounts open in a mode (S has no 1010, B has no 1095). */
export const accountsFor = (mode: Mode): LedgerAccount[] =>
  ACCOUNTS.filter((x) => x.only === undefined || x.only === mode);

/** The engine's facts about the open accounts (for the reports). */
export function factsOf(mode: Mode): AccountFact[] {
  return accountsFor(mode).map((x) => ({ code: x.code, name: x.name,
    nameAr: x.nameAr, type: x.type, accountClass: x.cls,
    normalSide: x.normal, contra: x.contra === true,
    wrongSide: x.code === "1090" ? "block-close" : "show" }));
}

/** The cash side of the clearing: account 1010 in B, 1095 in S. */
export const cashAccount = (mode: Mode): string =>
  mode === "B" ? "1010" : "1095";

/** The pay-confidential codes (the spec's one list, Appendix A). */
export const PAY_ACCOUNTS: readonly string[] = ACCOUNTS
  .filter((x) => x.cls === PC).map((x) => x.code);
