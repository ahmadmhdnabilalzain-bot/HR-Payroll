// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

type Pair = readonly [en: string, ar: string];

/** The statements' words, English and Arabic together. */
export const WORDS = {
  "title": ["Statements", "القوائم"],
  "lede": ["Prepared from the ledger: the journals posted up to the end " +
    "of the month you pick. Nothing here is posted or changed by " +
    "looking.", "أُعدّت من الدفتر: القيود المرحَّلة حتى نهاية الشهر " +
    "الذي تختاره. لا يُرحَّل شيء ولا يتغيّر بمجرد الاطلاع."],
  "crumb": ["Statements", "القوائم"],
  "loading": ["Loading the statements", "جارٍ تحميل القوائم"],
  "none": ["Nothing is posted yet, so there is nothing to prepare. The " +
    "statements appear once the first journal posts.",
  "لم يُرحَّل شيء بعد، فلا شيء لإعداده. تظهر القوائم عند ترحيل أول " +
    "قيد."],
  "prepared": ["{month}, prepared from the ledger",
    "{month}، أُعدّت من الدفتر"],
  // Tabs and pickers.
  "tab.trial": ["Trial balance", "ميزان المراجعة"],
  "tab.income": ["Income statement", "قائمة الدخل"],
  "tab.balance": ["Balance sheet", "الميزانية العمومية"],
  "tab.cash": ["Cash flow", "التدفق النقدي"],
  "tabs": ["Statements", "القوائم"],
  "month": ["Month", "الشهر"],
  "compare": ["Show the month before beside it",
    "اعرض الشهر السابق بجانبه"],
  "compare.rule": ["The comparison is the month before. For the balance " +
    "sheet it is the position at the end of that month.",
  "المقارنة بالشهر السابق. وفي الميزانية العمومية هي المركز في نهاية " +
    "ذلك الشهر."],
  // Columns.
  "col.account": ["Account", "الحساب"],
  "col.amount": ["Amount", "المبلغ"],
  "col.prior": ["Month before", "الشهر السابق"],
  "col.change": ["Change", "التغيّر"],
  "col.debit": ["Debit", "مدين"],
  "col.credit": ["Credit", "دائن"],
  "col.balance": ["Balance", "الرصيد"],
  "col.side": ["Side", "الجانب"],
  "col.date": ["Date", "التاريخ"],
  "col.journal": ["Journal", "القيد"],
  "col.memo": ["What it is", "الوصف"],
  "col.ref": ["Reference", "المرجع"],
  "col.kind": ["Kind", "النوع"],
  "col.billed": ["Billed", "المفوتر"],
  "col.settled": ["Credits and payments", "الإشعارات والمدفوعات"],
  "col.owed": ["Owed after", "المستحق بعدها"],
  "col.total": ["Total", "الإجمالي"],
  "side.debit": ["Dr", "مدين"],
  "side.credit": ["Cr", "دائن"],
  // Trial balance.
  "trial.title": ["Trial balance", "ميزان المراجعة"],
  "trial.note": ["Every account with its debits and credits to the end " +
    "of the month. The two totals are the same figure.",
  "كل حساب بمدينه ودائنه حتى نهاية الشهر. المجموعان رقم واحد."],
  // Income statement.
  "income.title": ["Income statement", "قائمة الدخل"],
  "income.note": ["Income and expenses of the month, from the journals " +
    "posted in it.", "إيرادات الشهر ومصروفاته من القيود المرحَّلة فيه."],
  "sec.income": ["Income", "الإيرادات"],
  "sec.expenses": ["Expenses", "المصروفات"],
  "tot.income": ["Total income", "إجمالي الإيرادات"],
  "tot.expenses": ["Total expenses", "إجمالي المصروفات"],
  "result": ["Result for the month", "نتيجة الشهر"],
  // Balance sheet.
  "balance.title": ["Balance sheet", "الميزانية العمومية"],
  "balance.note": ["The position at the end of the month. Nothing books " +
    "a closing entry, so the result to date is worked out from income " +
    "and expense and shown as its own line.",
  "المركز في نهاية الشهر. لا يُقيَّد قيد إقفال، فتُحسب النتيجة حتى " +
    "تاريخه من الإيرادات والمصروفات وتظهر في سطر مستقل."],
  "sec.assets": ["Assets", "الأصول"],
  "sec.liabilities": ["Liabilities", "الالتزامات"],
  "sec.equity": ["Equity", "حقوق الملكية"],
  "tot.assets": ["Total assets", "إجمالي الأصول"],
  "tot.liabilities": ["Total liabilities", "إجمالي الالتزامات"],
  "tot.equity": ["Total equity", "إجمالي حقوق الملكية"],
  "resultDate": ["Result to date", "النتيجة حتى تاريخه"],
  "tot.le": ["Liabilities, equity and result",
    "الالتزامات وحقوق الملكية والنتيجة"],
  // Cash flow.
  "cash.title": ["Cash flow", "التدفق النقدي"],
  "cash.note": ["Indirect method: the month's result, plus the change " +
    "in every other account, checked against the cash accounts. A rise " +
    "in an asset is cash out; a rise in a liability or equity is cash " +
    "in.", "الطريقة غير المباشرة: نتيجة الشهر مع التغيّر في كل حساب " +
    "آخر، ومطابقة مع حسابات النقد. ارتفاع الأصل نقد خارج، وارتفاع " +
    "الالتزام أو الملكية نقد داخل."],
  "cash.result": ["Result for the month", "نتيجة الشهر"],
  "cash.assets": ["Change in assets", "التغيّر في الأصول"],
  "cash.liabilities": ["Change in liabilities", "التغيّر في الالتزامات"],
  "cash.equity": ["Change in equity", "التغيّر في حقوق الملكية"],
  "cash.net": ["Net change in cash", "صافي التغيّر في النقد"],
  "cash.opening": ["Cash at the start of the month",
    "النقد في بداية الشهر"],
  "cash.closing": ["Cash at the end of the month",
    "النقد في نهاية الشهر"],
  "cash.accounts": ["Cash accounts at the end of the month",
    "حسابات النقد في نهاية الشهر"],
  // The checks.
  "check.title": ["Ties to the ledger", "تطابق الدفتر"],
  "check.ok": ["Every statement ties to the trial balance.",
    "كل القوائم تطابق ميزان المراجعة."],
  "check.trial.ok": ["Trial balance: debits equal credits.",
    "ميزان المراجعة: المدين يساوي الدائن."],
  "check.trial.bad": ["Trial balance: debits and credits differ.",
    "ميزان المراجعة: المدين والدائن مختلفان."],
  "check.balance.ok": ["Balance sheet: assets equal liabilities, equity " +
    "and result.", "الميزانية العمومية: الأصول تساوي الالتزامات وحقوق " +
    "الملكية والنتيجة."],
  "check.balance.bad": ["Balance sheet: assets differ from liabilities, " +
    "equity and result.", "الميزانية العمومية: الأصول تختلف عن الالتزامات " +
    "وحقوق الملكية والنتيجة."],
  "check.cash.ok": ["Cash flow: closing cash equals the cash accounts.",
    "التدفق النقدي: النقد الختامي يساوي حسابات النقد."],
  "check.cash.bad": ["Cash flow: closing cash differs from the cash " +
    "accounts.", "التدفق النقدي: النقد الختامي يختلف عن حسابات النقد."],
  // Account statement.
  "acct.title": ["Account statement: {account}",
    "كشف حساب: {account}"],
  "acct.opening": ["Balance at the start of the month",
    "الرصيد في بداية الشهر"],
  "acct.closing": ["Balance at the end of the month",
    "الرصيد في نهاية الشهر"],
  "acct.none": ["No journal touched this account in {month}.",
    "لم يمسّ أي قيد هذا الحساب في {month}."],
  "acct.note": ["The account's lines for the month in date order, with " +
    "the balance after each.", "سطور الحساب للشهر بترتيب التاريخ مع " +
    "الرصيد بعد كل سطر."],
  "acct.unknown": ["There is no such account.", "لا يوجد حساب بهذا الرقم."],
  "acct.open": ["Account statement", "كشف الحساب"],
  // Supplier statement.
  "sup.title": ["Supplier statement: {name}", "كشف المورّد: {name}"],
  "sup.opening": ["Owed at the start of the month",
    "المستحق في بداية الشهر"],
  "sup.closing": ["Owed at the end of the month",
    "المستحق في نهاية الشهر"],
  "sup.none": ["No bill, credit note or payment for this supplier in " +
    "{month}.", "لا فاتورة أو إشعار دائن أو دفعة لهذا المورّد في {month}."],
  "sup.note": ["Bills raise what is owed; credit notes and payments " +
    "lower it. Bills count once booked, payments once marked as paid.",
  "ترفع الفواتير المستحق وتخفضه الإشعارات الدائنة والمدفوعات. تُحتسب " +
    "الفاتورة عند قيدها والدفعة عند تعليمها كمدفوعة."],
  "sup.unknown": ["There is no such supplier.", "لا يوجد مورّد بهذا الرقم."],
  "sup.list": ["Supplier statements", "كشوف الموردين"],
  "sup.listNote": ["Open a supplier to see its bills and payments for " +
    "the month.", "افتح مورّدًا لترى فواتيره ومدفوعاته في الشهر."],
  "sup.noneAny": ["No supplier yet.", "لا مورّد بعد."],
  "kind.bill": ["Bill", "فاتورة"],
  "kind.credit-note": ["Credit note", "إشعار دائن"],
  "kind.payment": ["Payment", "دفعة"],
  // Explain drawers.
  "ex.account.summary": ["{name} for {month}, added up from the " +
    "journals posted to it.", "{name} لشهر {month}، مجموع القيود المرحَّلة " +
    "عليه."],
  "ex.section.summary": ["{what} for {month}: each account added up.",
    "{what} لشهر {month}: كل حساب مجموعًا."],
  "ex.forward": ["Balance brought forward", "الرصيد المرحَّل"],
  "ex.journalsLabel": ["Journals", "القيود"],
  "ex.none": ["No journal", "لا قيد"],
  "ex.more": ["and {n} more", "و{n} أخرى"],
  "ex.fromLedger": ["The ledger", "الدفتر"],
  "ex.rule": ["Each figure is the account's posted lines up to the end " +
    "of the month, on the account's own side. Nothing is rounded.",
  "كل رقم هو سطور الحساب المرحَّلة حتى نهاية الشهر على جانبه الطبيعي. " +
    "لا تقريب."],
  "ex.cashRule": ["The cash effect of an account is its credits minus " +
    "its debits in the month: a rise in an asset is cash out.",
  "الأثر النقدي للحساب هو دائنه ناقص مدينه في الشهر: ارتفاع الأصل نقد " +
    "خارج."],
  "ex.cite": ["Our own working, as we apply it",
    "حسابنا الخاص كما نطبّقه"],
  "ex.notComputed": ["Journals posted after the month's end.",
    "القيود المرحَّلة بعد نهاية الشهر."],
  "ex.scope": ["This company's ledger, posted journals only",
    "دفتر هذه الشركة، القيود المرحَّلة فقط"],
  // Why a run is refused.
  "why.not-statements": ["Not a statement step.", "ليست خطوة قائمة."],
  "why.bad-period": ["The month is not a valid month.",
    "الشهر ليس شهرًا صحيحًا."],
  "why.bad-statement": ["Not a statement this page makes.",
    "ليست قائمة تُعدّها هذه الصفحة."],
  "why.bad-output": ["Not a way to take a statement.",
    "ليست طريقة لأخذ القائمة."],
  "why.no-subject": ["The account or supplier is missing.",
    "الحساب أو المورّد غير محدد."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

/** One word in one language. */
export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type Say = (key: WordKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}

/** The words of a refusal code from whyNotStatements. */
export const whyWord = (code: string): WordKey =>
  `why.${code}` as WordKey;
