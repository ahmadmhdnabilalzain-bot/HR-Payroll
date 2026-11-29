import type { TaxCode } from "./model";

/**
 * The few chart-of-accounts codes payables needs. The demo has no
 * supplier chart of its own (its journal holds the pay accounts only),
 * so these are copied from the starting chart the API ships
 * (packages/api/src/ledger/templates/accounts.json); a test reads that
 * file and fails if a code or a name here drifts from it (the demo
 * ledger chart, ledger/accounts.ts, is held to the same file). The
 * client's own chart replaces them when the ledger module joins.
 */
export interface Account {
  code: string;
  en: string;
  ar: string;
  /** The tax code the chart suggests for this account, if it has one. */
  taxCode?: TaxCode;
}

/** Where a booked bill is owed, and where payment passes through. */
export const TRADE_PAYABLES = "2010";
export const INPUT_VAT_HELD = "1415";
export const RELEASED_NOT_CLEARED = "1090";
export const CASH_ACCOUNT = "1010";

export const EXPENSE_ACCOUNTS: readonly Account[] = [
  { code: "5410", en: "Visa and ID costs", ar: "تكاليف التأشيرات والهوية" },
  { code: "5430", en: "Training", ar: "التدريب" },
  { code: "6110", en: "Computer equipment expensed",
    ar: "معدات تقنية المعلومات المحملة على المصروف" },
  { code: "6120", en: "Software", ar: "البرمجيات" },
  { code: "6210", en: "Fuel", ar: "الوقود" },
  { code: "6240", en: "Vehicle insurance", ar: "تأمين المركبات" },
  { code: "6410", en: "Government and PRO fees",
    ar: "الرسوم الحكومية ورسوم المعقّب", taxCode: "UND" },
  { code: "6420", en: "Professional and agent fees",
    ar: "الأتعاب المهنية وأتعاب الوكلاء" },
  { code: "6510", en: "Entertainment (non-staff)",
    ar: "الضيافة (لغير الموظفين)" },
];

/** The other accounts the events name, for the ledger's join. */
export const SYSTEM_ACCOUNTS: readonly Account[] = [
  { code: CASH_ACCOUNT, en: "Cash account", ar: "البنك" },
  { code: RELEASED_NOT_CLEARED, en: "Payments released, not yet cleared",
    ar: "مدفوعات صدرت ولم تتم تسويتها" },
  { code: INPUT_VAT_HELD, en: "Input VAT, held pending",
    ar: "ضريبة المدخلات، قيد الانتظار" },
  { code: TRADE_PAYABLES, en: "Trade payables", ar: "ذمم الموردين الدائنة" },
];

export const accountName = (code: string, lang: "en" | "ar"): string => {
  const a = [...EXPENSE_ACCOUNTS, ...SYSTEM_ACCOUNTS]
    .find((x) => x.code === code);
  return a === undefined ? code : a[lang];
};

/** "6120: Software". The colon keeps a code from reading as an amount. */
export const accountLabel = (code: string, lang: "en" | "ar"): string =>
  `${code}: ${accountName(code, lang)}`;

export const isExpenseAccount = (code: string): boolean =>
  EXPENSE_ACCOUNTS.some((a) => a.code === code);

/** The tax code words, as the company's code table names them. */
export const TAX_CODE_NAMES: Record<TaxCode, { en: string; ar: string }> = {
  SR: { en: "Standard rate", ar: "السعر المعياري" },
  ZR: { en: "Zero rate", ar: "السعر الصفري" },
  EX: { en: "Exempt", ar: "معفى" },
  OOS: { en: "Out of scope", ar: "خارج النطاق" },
  UND: { en: "Not decided", ar: "لم يُحدد بعد" },
};
