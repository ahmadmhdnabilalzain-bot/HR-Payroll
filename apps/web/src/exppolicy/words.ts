// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The expense policy's words, English and Arabic together (the shared
 * catalogue is a shared list, so this module keeps its own pairs; a
 * test holds that every key has both with the same placeholders).
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  "off.title": ["Expense policy is off", "سياسة المصروفات متوقفة"],
  "off.text": ["No limit is checked and no claim is flagged until HR " +
    "or the General manager switches the policy on in Setup.",
  "لا يُفحص أي حد ولا تُعلَّم أي مطالبة حتى تشغّل الموارد البشرية أو " +
    "المدير العام السياسة من الإعدادات."],
  "off.open": ["Open the policy setup", "افتح إعداد السياسة"],
  "outside": ["You cannot open this page.", "لا يمكنك فتح هذه الصفحة."],
  "set.title": ["Expense policy", "سياسة المصروفات"],
  "set.lede": ["Limits for each category and grade, and the amount above " +
    "which a receipt is needed. A saved policy is a new version; older " +
    "versions stay on the list.",
  "حدود لكل فئة ودرجة، والمبلغ الذي يلزم فوقه إيصال. كل حفظ نسخة جديدة " +
    "وتبقى النسخ القديمة في القائمة."],
  "set.on": ["Check claims against this policy",
    "افحص المطالبات وفق هذه السياسة"],
  "set.onHelp": ["On, with no limits set until you add some. While off, " +
    "nothing is checked.",
  "تعمل ولا حدود فيها حتى تضيف حدودًا. وهي متوقفة لا يُفحص شيء."],
  "set.rules": ["Limits", "الحدود"],
  "set.category": ["Category", "الفئة"],
  "set.grade": ["Grade", "الدرجة"],
  "set.allGrades": ["All grades", "كل الدرجات"],
  "set.gradeN": ["Grade {n}", "الدرجة {n}"],
  "set.perItem": ["Most per item (AED)", "الحد الأقصى للبند (درهم)"],
  "set.monthly": ["Most per month (AED)", "الحد الأقصى شهريًا (درهم)"],
  "set.receipt": ["Receipt needed above (AED)",
    "الإيصال مطلوب فوق (درهم)"],
  "set.over": ["When over the limit", "عند تجاوز الحد"],
  "set.block": ["Block", "منع"],
  "set.flag": ["Flag", "تعليم"],
  "set.noLimit": ["No limit", "بلا حد"],
  "set.add": ["Add a limit", "أضف حدًا"],
  "set.remove": ["Remove this limit", "احذف هذا الحد"],
  "set.save": ["Save as a new version", "احفظ كنسخة جديدة"],
  "set.saved": ["Expense policy saved", "تم حفظ سياسة المصروفات"],
  "set.badAmount": ["An amount is not a valid AED amount.",
    "أحد المبالغ ليس مبلغًا صحيحًا بالدرهم."],
  "set.dupRule": ["Two limits are for the same category and grade.",
    "حدّان لنفس الفئة والدرجة."],
  "set.versions": ["Versions", "النسخ"],
  "set.version": ["Version {n}, saved {on}: {state}, {count} limits",
    "النسخة {n}، حُفظت في {on}: {state}، {count} حدود"],
  "set.stateOn": ["on", "تعمل"],
  "set.stateOff": ["off", "متوقفة"],
  "set.noVersion": ["No version saved yet. No limits are set.",
    "لم تُحفظ نسخة بعد. لا توجد حدود."],
  "set.note": ["Block stops the claim until the person is asked again; " +
    "flag lets it go on and shows it to HR. A missing receipt and a " +
    "possible duplicate follow the category's rule, and a duplicate is " +
    "always a flag.",
  "المنع يوقف المطالبة حتى يُسأل الشخص مرة أخرى، والتعليم يتركها تمضي " +
    "ويُظهرها للموارد البشرية. الإيصال الناقص والتكرار المحتمل يتبعان " +
    "قاعدة الفئة، والتكرار تعليم دائمًا."],
  "br.title": ["Policy breaches", "مخالفات السياسة"],
  "br.lede": ["Expense claims checked against the policy in force. Each " +
    "breach is signed off as an exception with a reason, or returned to " +
    "the person.",
  "مطالبات المصروفات مفحوصة وفق السياسة السارية. تُوقَّع كل مخالفة " +
    "استثناءً مع سبب أو تُعاد إلى صاحبها."],
  "br.mineTitle": ["My claim checks", "فحوصات مطالباتي"],
  "br.mineLede": ["How your own claims stand against the expense policy.",
    "موقف مطالباتك من سياسة المصروفات."],
  "br.none": ["Every claim checked sits within the policy.",
    "كل مطالبة مفحوصة ضمن السياسة."],
  "br.gTitle": ["The breach list fills when a claim goes past the policy",
    "تمتلئ قائمة المخالفات عند تجاوز مطالبة للسياسة"],
  "br.gMine": ["The checks on your claims fill when you send a claim",
    "تمتلئ فحوصات مطالباتك عند إرسالك مطالبة"],
  "br.gWhy": ["Each claim is read against the expense policy in force, " +
    "and none has gone past it so far.",
    "تُقرأ كل مطالبة وفق سياسة المصروفات السارية، ولم تتجاوزها أي مطالبة " +
      "حتى الآن."],
  "br.gS1": ["A claim is sent in.", "تُرسل مطالبة."],
  "br.gS2": ["It is checked against each limit in the policy.",
    "تُفحص وفق كل حد في السياسة."],
  "br.gS3": ["A claim that goes past a limit is listed here with its " +
    "reason.", "تُدرج هنا المطالبة التي تتجاوز حدًا مع سببها."],
  "br.claim": ["{who}: {what}, {date}", "{who}: {what}، {date}"],
  "br.why": ["Why", "لماذا"],
  "br.signOff": ["Sign off exception", "وقّع الاستثناء"],
  "br.return": ["Return to the person", "أعده إلى صاحبه"],
  "br.reason": ["Reason for the exception", "سبب الاستثناء"],
  "br.confirm": ["Sign off with this reason", "وقّع بهذا السبب"],
  "br.cancel": ["Cancel", "إلغاء"],
  "br.needReason": ["Write a reason first.", "اكتب السبب أولًا."],
  "br.open": ["Open", "مفتوحة"],
  "br.blocked": ["Blocked", "ممنوعة"],
  "br.signed": ["Exception signed off by {by} on {on}: {reason}",
    "استثناء وقّعه {by} في {on}: {reason}"],
  "br.signedMine": ["An exception was signed off on {on}.",
    "وُقّع استثناء في {on}."],
  "br.returned": ["Returned to the person by {by} on {on}",
    "أُعيدت إلى صاحبها بواسطة {by} في {on}"],
  "br.done": ["Exception signed off", "تم توقيع الاستثناء"],
  "br.back": ["Claim returned", "أُعيدت المطالبة"],
  "br.count": ["{count} breaches", "{count} مخالفات"],
  "code.OVER_ITEM_LIMIT": ["Over the item limit", "فوق حد البند"],
  "code.OVER_MONTH_LIMIT": ["Over the monthly limit", "فوق الحد الشهري"],
  "code.RECEIPT_MISSING": ["Receipt missing", "الإيصال ناقص"],
  "code.DUPLICATE_SUSPECT": ["Possible duplicate", "تكرار محتمل"],
  "rp.title": ["Expenses by person, category and cost centre",
    "المصروفات حسب الشخص والفئة ومركز التكلفة"],
  "rp.person": ["By person", "حسب الشخص"],
  "rp.category": ["By category", "حسب الفئة"],
  "rp.centre": ["By cost centre", "حسب مركز التكلفة"],
  "rp.month": ["Month", "الشهر"],
  "rp.allMonths": ["All months", "كل الأشهر"],
  "rp.col.person": ["Person", "الشخص"],
  "rp.col.category": ["Category", "الفئة"],
  "rp.col.centre": ["Cost centre", "مركز التكلفة"],
  "rp.col.claims": ["Claims", "المطالبات"],
  "rp.col.amount": ["Amount", "المبلغ"],
  "rp.col.breaches": ["Breaches", "المخالفات"],
  "rp.total": ["Total", "المجموع"],
  "rp.figure": ["Claimed", "المطالَب به"],
  "rp.period": ["{month}, as of {on}", "{month}، حتى {on}"],
  "rp.note": ["Each claim is counted once in the month of its date, " +
    "VAT included. A cost centre is the person's department.",
  "تُحسب كل مطالبة مرة واحدة في شهر تاريخها شاملة الضريبة. مركز " +
    "التكلفة هو قسم الشخص."],
  "rp.csv": ["expense-report", "تقرير-المصروفات"],
  "ex.claims": ["Claims counted", "المطالبات المحتسبة"],
  "ex.from": ["Expense claims", "مطالبات المصروفات"],
  "ex.claimLine": ["{who}, {what}, {date}", "{who}، {what}، {date}"],
  "ex.sum": ["Total claimed", "إجمالي المطالَب به"],
  "ex.sumFor": ["Claimed by {name}", "ما طالب به {name}"],
  "ex.sumSummary": ["The claims below, added up for the month chosen.",
    "المطالبات أدناه مجموعة للشهر المختار."],
  "ex.scopeReport": ["Company expense claims", "مطالبات مصروفات الشركة"],
  "ex.scope": ["Company expense policy, version {n}",
    "سياسة مصروفات الشركة، النسخة {n}"],
  "ex.rule": ["Company expense policy, version {n}",
    "سياسة مصروفات الشركة، النسخة {n}"],
  "ex.ruleItem": ["No single item may be more than the limit.",
    "لا يجوز أن يزيد بند واحد على الحد."],
  "ex.ruleMonth": ["All items of one category in one month may not " +
    "add up to more than the limit.",
  "لا يجوز أن يزيد مجموع بنود الفئة الواحدة في الشهر على الحد."],
  "ex.ruleReceipt": ["An item above the amount needs a receipt.",
    "البند الأعلى من المبلغ يحتاج إلى إيصال."],
  "ex.ruleDup": ["The same person, category, date and amount twice is " +
    "flagged for a look.",
  "يُعلَّم تكرار الشخص والفئة والتاريخ والمبلغ نفسها لمراجعته."],
  "ex.before": ["Already counted this month", "المحتسب سابقًا هذا الشهر"],
  "ex.this": ["This item", "هذا البند"],
  "ex.total": ["Total", "المجموع"],
  "ex.limit": ["The limit", "الحد"],
  "ex.gradeAll": ["all grades", "كل الدرجات"],
  "ex.twin": ["Repeats {twin}", "يكرر {twin}"],
  "ex.sumItem": ["{code} on {who}'s claim", "{code} في مطالبة {who}"],
  "ex.itemSummary": ["{what} is over what the policy allows for one item.",
    "{what} أعلى مما تسمح به السياسة للبند الواحد."],
  "ex.monthSummary": ["{what} takes the month over what the policy " +
    "allows for the category.",
  "{what} يجعل الشهر أعلى مما تسمح به السياسة للفئة."],
  "ex.receiptSummary": ["{what} is above the amount that needs a receipt " +
    "and none is attached.",
  "{what} أعلى من المبلغ الذي يلزمه إيصال ولا إيصال مرفق."],
  "ex.dupSummary": ["{what} looks the same as another claim.",
    "{what} يشبه مطالبة أخرى."],
  "ex.notPaid": ["Whether the claim is paid. The pay run decides that.",
    "هل تُدفع المطالبة. يقرر ذلك كشف الرواتب."],
  "ex.grade": ["Grade", "الدرجة"],
  "ex.person": ["Person", "الشخص"],
  "ex.month": ["Month", "الشهر"],
  "ex.record": ["Expense claim", "مطالبة مصروفات"],
  "ex.rulesOf": ["Policy rule", "قاعدة السياسة"],
  "ex.unknownGrade": ["No grade", "بلا درجة"],
  "expense.other": ["Other", "أخرى"],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Say = (key: WordKey, vars?: Record<string, string | number>)
  => string;

export function say(lang: "en" | "ar", key: WordKey,
  vars: Record<string, string | number> = {}): string {
  const pair: Pair = WORDS[key];
  return pair[lang === "ar" ? 1 : 0].replace(/\{(\w+)\}/g, (all, n: string) =>
    vars[n] === undefined ? all : String(vars[n]));
}

export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}
