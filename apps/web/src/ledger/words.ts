// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { wordVars } from "../tenant/tenant";
import type { Why } from "./periods";
import { MAP_WORDS } from "./words-map";
import { CLAIM_WORDS } from "./words-claims";

/**
 * The ledger's words, English and Arabic together. The shared i18n
 * catalogue is a shared list, so this module keeps its own pairs; a
 * test holds that every key has both and that the placeholders agree.
 * `{salaryFile}`, `{SalaryFile}` and `{payrollBank}` are the tenant's
 * words, filled from the tenant config at the time of use.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  // Pages and their ledes.
  "journals.title": ["Journals", "القيود"],
  "journals.lede": ["What the pay run, the {salaryFile} and the " +
    "statement posted, and what people booked by hand. A posted journal " +
    "is never edited: a reversal is a new journal.",
  "ما رحّله كشف الرواتب والملف وكشف الحساب وما قيّده الأفراد يدويًا. " +
    "لا يُعدَّل قيد مرحَّل: العكس قيد جديد."],
  "journals.new": ["New manual journal", "قيد يدوي جديد"],
  "journals.none": ["Nothing is posted yet. The pay run posts the " +
    "moment the General manager signs it off.",
  "لم يُرحَّل شيء بعد. يُرحَّل كشف الرواتب فور توقيع المدير العام."],
  "journals.period": ["Posted so far", "المرحَّل حتى الآن"],
  "journals.figure": ["Journals posted", "القيود المرحَّلة"],
  "col.number": ["Journal", "القيد"],
  "col.date": ["Date", "التاريخ"],
  "col.source": ["Source", "المصدر"],
  "col.memo": ["What it is", "الوصف"],
  "col.amount": ["Amount", "المبلغ"],
  "col.state": ["State", "الحالة"],
  "col.account": ["Account", "الحساب"],
  "col.department": ["Department", "القسم"],
  "col.debit": ["Debit", "مدين"],
  "col.credit": ["Credit", "دائن"],
  "col.balance": ["Balance", "الرصيد"],
  "col.side": ["Side", "الجانب"],
  "col.total": ["Total", "الإجمالي"],
  "state.posted": ["Posted", "مرحَّل"],
  "state.reversed": ["Reversed by {n}", "معكوس بالقيد {n}"],
  "state.reversal": ["Reversal of {n}", "عكس القيد {n}"],
  "side.debit": ["Dr", "مدين"],
  "side.credit": ["Cr", "دائن"],
  // What each journal came from.
  "source.pay-run": ["Pay run signed off", "كشف الرواتب موقَّع"],
  "source.salary-file": ["{SalaryFile} marked as paid",
    "الملف مُعلَّم كمدفوع"],
  "source.stmt-match": ["Statement matched", "كشف الحساب مطابق"],
  "source.final-settlement": ["Leaver settlement signed off",
    "تسوية مغادر موقَّعة"],
  "source.manual": ["Manual journal", "قيد يدوي"],
  "source.reversal": ["Reversal", "عكس قيد"],
  "source.other-payment": ["Other payment, not a payroll",
    "دفعة أخرى، ليست كشف رواتب"],
  "source.supplier": ["Supplier bill or payment", "فاتورة مورّد أو دفعة"],
  "source.gratuity-accrual": ["Gratuity accrual of the signed-off run",
    "استحقاق مكافأة نهاية الخدمة لكشف الرواتب الموقَّع"],
  "source.sales": ["Sales invoice or receipt", "فاتورة مبيعات أو إيصال"],
  "source.stock": ["Stock movement", "حركة مخزون"],
  "source.assets": ["Fixed asset, depreciation or disposal",
    "أصل ثابت أو إهلاك أو استبعاد"],
  "source.purchase": ["Goods received, not yet billed",
    "بضاعة مستلمة لم تُفوتر بعد"],
  "source.pos": ["Till shift takings", "مقبوضات وردية الصندوق"],
  "source.opening": ["Demo opening", "افتتاحي تجريبي"],
  // The demo opening journals (opening.ts).
  "opening.title": ["Demo opening journals", "قيود الافتتاح التجريبية"],
  "opening.lede": ["The sample company's history from before the " +
    "ledger's window, posted as journals (series OB) so the books tie to " +
    "each list: sales invoices, supplier bills, the stock count and the " +
    "fixed assets. Demo data, invented for this demo.",
  "تاريخ الشركة النموذجية قبل نافذة الأستاذ، مرحَّل كقيود (السلسلة OB) " +
    "لتتطابق الدفاتر مع كل قائمة: فواتير المبيعات وفواتير الموردين وجرد " +
    "المخزون والأصول الثابتة. بيانات تجريبية مختلَقة لهذا العرض."],
  "opening.row": ["{n} journals", "{n} قيود"],
  "opening.sales": ["Sales invoices, credit note and receipts",
    "فواتير المبيعات وإشعار الدائن والإيصالات"],
  "opening.supplier": ["Supplier bills and the paid proposal",
    "فواتير الموردين ومقترح الدفع المدفوع"],
  "opening.purchase": ["Goods received, not yet billed",
    "بضاعة مستلمة لم تُفوتر بعد"],
  "opening.stock": ["Opening stock count", "جرد المخزون الافتتاحي"],
  "opening.assets": ["Fixed assets brought forward",
    "الأصول الثابتة المرحَّلة من قبل"],
  // What posts next.
  "next.title": ["What posts next", "ما سيُرحَّل لاحقًا"],
  "next.sub": ["Each row is a line of the posting matrix and where it " +
    "stands now.", "كل صف سطر من مصفوفة الترحيل وحالته الآن."],
  "next.posted": ["Posted ({n})", "مرحَّل ({n})"],
  "wait.run-unsigned": ["Waits for the General manager to sign off " +
    "the pay run", "بانتظار توقيع المدير العام على كشف الرواتب"],
  "wait.file-unpaid": ["Waits for HR to mark the {salaryFile} as paid",
    "بانتظار أن يعلّم الموارد البشرية الملف كمدفوع"],
  "wait.no-statement": ["Waits for {payrollBank} statement to be " +
    "loaded in the reconciliation",
  "بانتظار تحميل كشف حساب {payrollBank} في المطابقة"],
  "wait.file-differs": ["The statement and the journal differ: settle " +
    "it in the reconciliation", "الكشف والقيد مختلفان: عالج ذلك في المطابقة"],
  "wait.none-agreed": ["Waits for a leaver's settlement to be signed off",
    "بانتظار توقيع تسوية مغادر"],
  "wait.no-map": ["Not posted: no account is set for a claim's " +
    "category yet", "غير مرحَّل: لا حساب لفئة المطالبة بعد"],
  "wait.no-run-entry": ["Waits for the pay run's journal",
    "بانتظار قيد كشف الرواتب"],
  // Manual journals waiting for a second person.
  "draft.title": ["Waiting for sign-off", "بانتظار التوقيع"],
  "draft.by": ["Prepared by {name} on {date}",
    "أعدّه {name} في {date}"],
  "draft.reason": ["Reason", "السبب"],
  "draft.sign": ["Sign off", "وقّع"],
  "draft.decline": ["Decline", "ارفض"],
  "draft.declineTitle": ["Decline this manual journal", "رفض هذا القيد اليدوي"],
  "draft.declineSubmit": ["Decline the journal", "ارفض القيد"],
  "draft.waitFor": ["Waiting for {name}", "بانتظار {name}"],
  "draft.why": ["Why are you declining?", "لماذا ترفض؟"],
  "draft.send": ["Decline with this reason", "ارفض بهذا السبب"],
  "draft.cancel": ["Not now", "ليس الآن"],
  "draft.signed": ["Signed off and posted", "تم التوقيع والترحيل"],
  "draft.declined": ["Declined. Nothing was posted.",
    "تم الرفض. لم يُرحَّل شيء."],
  "draft.declinedBy": ["Declined: {note}", "مرفوض: {note}"],
  // One journal.
  "j.title": ["Journal {n}", "القيد {n}"],
  "j.lede": ["Every line balances: debits equal credits. The journal " +
    "cannot be changed; a reversal puts a mistake right.",
  "كل سطر متوازن: المدين يساوي الدائن. لا يمكن تعديل القيد؛ العكس " +
    "يصحّح الخطأ."],
  "j.status": ["State", "الحالة"],
  "j.source": ["Source", "المصدر"],
  "j.entry": ["Event date", "تاريخ الحدث"],
  "j.posting": ["Posting date", "تاريخ الترحيل"],
  "j.period": ["Month", "الشهر"],
  "j.moved": ["{p}, tagged: the event belongs to {o}",
    "{p}، موسوم: الحدث يخص {o}"],
  "j.memo": ["What it is", "الوصف"],
  "j.reason": ["Reason", "السبب"],
  "j.prepared": ["Prepared by", "أعدّه"],
  "j.signed": ["Signed off by", "وقّعه"],
  "j.rule": ["Rule", "القاعدة"],
  "j.reverses": ["Reverses", "يعكس"],
  "j.reversedBy": ["Reversed by", "عكسه"],
  "j.system": ["The system, from the event", "النظام، من الحدث"],
  "j.rolled": ["Departments under 3 people are rolled up into the " +
    "company line, so this journal has fewer lines than the Payroll " +
    "journal report. The totals are the same.",
  "الأقسام التي يقل عدد أفرادها عن 3 تُدمج في سطر الشركة، لذا عدد " +
    "أسطر هذا القيد أقل من تقرير قيود الرواتب. الإجماليات متطابقة."],
  "j.reverse": ["Reverse this journal", "اعكس هذا القيد"],
  "j.reverseWhy": ["Reason for the reversal", "سبب العكس"],
  "j.reverseGo": ["Post the reversal", "رحّل العكس"],
  "j.reverseNote": ["A reversal is a new journal that swaps every " +
    "debit and credit. The first journal stays as it is.",
  "العكس قيد جديد يبدّل كل مدين ودائن. يبقى القيد الأول كما هو."],
  "j.reversed": ["Reversal posted", "تم ترحيل العكس"],
  "j.lines": ["Lines", "الأسطر"],
  "j.notFound": ["There is no journal with that number.",
    "لا قيد بهذا الرقم."],
  "j.back": ["Back to the journals", "العودة إلى القيود"],
  // The manual journal form.
  "f.title": ["New manual journal", "قيد يدوي جديد"],
  "f.lede": ["Book what no event posts. It needs a reason and a second " +
    "person to sign it off; until then nothing is posted.",
  "قيّد ما لا يرحّله أي حدث. يحتاج إلى سبب وتوقيع شخص ثانٍ، ولا يُرحَّل " +
    "شيء قبل ذلك."],
  "f.date": ["Date of the event", "تاريخ الحدث"],
  "f.memo": ["What it is", "الوصف"],
  "f.reason": ["Why it is booked by hand", "لماذا يُقيَّد يدويًا"],
  "f.lines": ["Lines", "الأسطر"],
  "f.account": ["Account", "الحساب"],
  "f.pick": ["Pick an account", "اختر حسابًا"],
  "f.debit": ["Debit (AED)", "مدين (درهم)"],
  "f.credit": ["Credit (AED)", "دائن (درهم)"],
  "f.note": ["Line note", "ملاحظة السطر"],
  "f.add": ["Add a line", "أضف سطرًا"],
  "f.remove": ["Remove line {n}", "احذف السطر {n}"],
  "f.totalDr": ["Debits", "المدين"],
  "f.totalCr": ["Credits", "الدائن"],
  "f.diff": ["Difference", "الفرق"],
  "f.balanced": ["Debits equal credits", "المدين يساوي الدائن"],
  "f.unbalanced": ["Debits and credits differ", "المدين والدائن مختلفان"],
  "f.send": ["Send for sign-off", "أرسل للتوقيع"],
  "f.sent": ["Sent to {name} to sign off",
    "أُرسل إلى {name} للتوقيع"],
  "f.readOnly": ["You can look but not book.",
    "يمكنك الاطلاع دون القيد."],
  "f.onlyHr": ["HR prepares a manual journal and the General manager " +
    "signs it off.", "تعدّ الموارد البشرية القيد اليدوي ويوقّعه المدير " +
    "العام."],
  // Why a step is refused (periods.ts `Why`).
  "why.closed-final": ["A closed month stays closed.",
    "الشهر المقفل يبقى مقفلًا."],
  "why.bad-move": ["That move is not allowed from this state.",
    "هذا الانتقال غير مسموح من هذه الحالة."],
  "why.already-waiting": ["This month already has a request waiting.",
    "لهذا الشهر طلب بانتظار القرار."],
  "why.need-reason": ["Give a reason.", "اذكر السبب."],
  "why.no-request": ["That request is not there.", "الطلب غير موجود."],
  "why.already-decided": ["That is already decided.",
    "تم اتخاذ القرار بشأنه."],
  "why.same-person": ["You prepared this, so someone else signs it off.",
    "أنت من أعدّه، لذا يوقّعه شخص آخر."],
  "why.need-decline-reason": ["Give a reason for declining.",
    "اذكر سبب الرفض."],
  "why.unbalanced": ["Debits and credits differ.",
    "المدين والدائن مختلفان."],
  "why.too-few-lines": ["A journal needs two lines or more.",
    "يحتاج القيد إلى سطرين أو أكثر."],
  "why.line-sides": ["Each line is a debit or a credit above zero, " +
    "never both.", "كل سطر مدين أو دائن بقيمة أكبر من صفر، وليس كليهما."],
  "why.no-account": ["Pick an account on every line.",
    "اختر حسابًا لكل سطر."],
  "why.closed-month": ["That month is closed: only an exception can " +
    "post into it.", "هذا الشهر مقفل: لا يُرحَّل فيه إلا باستثناء."],
  "why.soft-closed-month": ["That month is soft-closed: reopen it " +
    "first, with a second person.",
  "هذا الشهر مغلق مبدئيًا: أعد فتحه أولًا بموافقة شخص ثانٍ."],
  "why.no-open-month": ["No open month to post into.",
    "لا شهر مفتوح للترحيل."],
  "why.bad-date": ["Give a real date.", "أدخل تاريخًا صحيحًا."],
  "why.no-journal": ["That journal is not there.", "القيد غير موجود."],
  "why.already-reversed": ["It is already reversed.",
    "تم عكسه من قبل."],
  "why.is-reversal": ["A reversal is not reversed again: post a new " +
    "journal instead.", "لا يُعكس العكس: رحّل قيدًا جديدًا."],
  "why.not-waiting": ["It is not waiting for a decision.",
    "ليس بانتظار قرار."],
  "why.bad-amount": ["Give amounts as AED with up to two decimals.",
    "أدخل المبالغ بالدرهم بحد أقصى منزلتين عشريتين."],
  "why.no-run": ["The pay run is not signed off yet.",
    "لم يُوقَّع كشف الرواتب بعد."],
  "why.already-paid": ["It is already marked as paid.",
    "تم تعليمه كمدفوع من قبل."],
  // The posting matrix.
  "m.title": ["Posting matrix", "مصفوفة الترحيل"],
  "m.lede": ["Which event posts which accounts. The demo makes its " +
    "journals from this table, so what you read here is what posts.",
  "أي حدث يرحّل إلى أي حسابات. يصنع العرض قيوده من هذا الجدول، فما " +
    "تقرؤه هنا هو ما يُرحَّل."],
  "m.event": ["Event", "الحدث"],
  "m.who": ["Who makes it happen", "من يُحدثه"],
  "m.posts": ["Posts", "يرحّل"],
  "m.series": ["Series", "السلسلة"],
  "m.rule": ["Rule", "القاعدة"],
  "m.standing": ["Where it stands", "حالته الآن"],
  "m.manual": ["Manual journals and reversals are posted by hand and " +
    "are not in this table: see Journals.",
  "القيود اليدوية والعكس تُرحَّل يدويًا وليست في هذا الجدول: راجع القيود."],
  "m.coded": ["the claim's expense account", "حساب مصروف المطالبة"],
  "m.mode": ["Cash is the settlement control account: the client's own " +
    "ledger holds the cash.", "النقد هو حساب التسوية: دفتر العميل " +
    "يحتفظ بالنقد."],
  "m.modeB": ["Cash is held in the company's own cash account.",
    "النقد محفوظ في الحساب البنكي للشركة."],
  "ev.pay-run": ["Pay run signed off", "كشف الرواتب موقَّع"],
  "ev.salary-file": ["{SalaryFile} marked as paid",
    "الملف مُعلَّم كمدفوع"],
  "ev.stmt-match": ["Statement line matched", "سطر كشف الحساب مطابق"],
  "ev.final-settlement": ["Leaver settlement signed off",
    "تسوية مغادر موقَّعة"],
  "ev.expense-claim": ["Expense claim signed off", "مطالبة مصروف موقَّعة"],
  "signer.gm": ["The General manager signs off",
    "يوقّع المدير العام"],
  "signer.hr": ["HR marks it", "تعلّمه الموارد البشرية"],
  "signer.system": ["Automatic, when the statement matches",
    "تلقائي عند مطابقة الكشف"],
  "term.basic": ["basic pay, by department",
    "الراتب الأساسي حسب القسم"],
  "term.housing": ["housing and transport, by department",
    "السكن والمواصلات حسب القسم"],
  "term.allowances": ["other allowances, by department",
    "بدلات أخرى حسب القسم"],
  "term.overtime": ["overtime, by department",
    "العمل الإضافي حسب القسم"],
  "term.otherPay": ["other pay, by department", "أجور أخرى حسب القسم"],
  "term.employer": ["employer social security (not computed in the " +
    "demo)", "الضمان الاجتماعي على صاحب العمل (غير محسوب في العرض)"],
  "term.netFile": ["net pay in the {salaryFile}",
    "صافي الرواتب في الملف"],
  "term.netHeld": ["net pay held out of the file",
    "صافي الرواتب المحجوزة خارج الملف"],
  "term.social": ["social security", "الضمان الاجتماعي"],
  "term.loan": ["loan instalments taken from pay",
    "أقساط القروض المخصومة من الراتب"],
  "term.fine": ["fines taken from pay", "غرامات مخصومة من الراتب"],
  "term.otherDed": ["other deductions", "استقطاعات أخرى"],
  "term.gratuity": ["gratuity", "مكافأة نهاية الخدمة"],
  "term.leave": ["unused leave pay", "بدل الإجازات غير المستخدمة"],
  "term.settleNet": ["the settlement, net", "صافي التسوية"],
  "term.claim": ["the claim", "المطالبة"],
  "term.other": ["the amount", "المبلغ"],
  // The chart of accounts.
  "c.title": ["Chart of accounts", "دليل الحسابات"],
  "c.lede": ["The accounts the books use. Payroll accounts are marked; " +
    "each opens its lines, and each line opens its journal.",
  "الحسابات التي تعتمدها الدفاتر. حسابات الرواتب معلَّمة؛ يفتح كل حساب " +
    "أسطره ويفتح كل سطر قيده."],
  "c.period": ["Open in this ledger", "المفتوحة في هذا الدفتر"],
  "c.type": ["Type", "النوع"],
  "c.normal": ["Normal side", "الجانب الطبيعي"],
  "c.class": ["Class", "الفئة"],
  "c.note": ["Holds", "تحتوي"],
  "c.payroll": ["Payroll account", "حساب رواتب"],
  "c.count": ["{n} accounts", "{n} حسابًا"],
  "type.asset": ["Asset", "أصل"],
  "type.liability": ["Liability", "التزام"],
  "type.equity": ["Equity", "حقوق ملكية"],
  "type.income": ["Income", "إيراد"],
  "type.expense": ["Expense", "مصروف"],
  "class.normal": ["Normal", "عادي"],
  "class.pay-confidential": ["Pay, restricted", "رواتب، مقيّد"],
  "class.tax": ["Tax", "ضريبة"],
  "class.clearing": ["Clearing", "تسوية"],
  // One account.
  "a.lede": ["Every line posted to this account, oldest first, with the " +
    "running balance. Each line opens its journal.",
  "كل سطر رُحِّل إلى هذا الحساب، من الأقدم، مع الرصيد الجاري. يفتح كل " +
    "سطر قيده."],
  "a.none": ["Nothing has posted to this account yet.",
    "لم يُرحَّل شيء إلى هذا الحساب بعد."],
  "a.notFound": ["There is no account with that code.",
    "لا حساب بهذا الرمز."],
  "a.back": ["Back to the chart", "العودة إلى الدليل"],
  "a.closing": ["Balance now", "الرصيد الآن"],
  // The trial balance.
  "t.title": ["Trial balance", "ميزان المراجعة"],
  "t.lede": ["Every account with the debits and credits posted to it. " +
    "The two columns add up to the same figure.",
  "كل حساب مع المدين والدائن المرحَّلين إليه. يجتمع العمودان على الرقم " +
    "نفسه."],
  "t.period": ["Everything posted, to the demo's today",
    "كل ما رُحِّل حتى اليوم في العرض"],
  "t.ok": ["Debits equal credits, exactly", "المدين يساوي الدائن تمامًا"],
  "t.bad": ["Debits and credits do not balance",
    "المدين والدائن غير متوازنين"],
  "t.none": ["The trial balance fills when the first journal posts",
    "يمتلئ ميزان المراجعة عند ترحيل أول قيد"],
  "t.noneWhy": ["Until a journal posts there are no debits or credits to " +
    "add up, so the two columns have nothing to compare.",
  "إلى أن يُرحَّل قيد لا يوجد مدين ولا دائن للجمع، فلا شيء في العمودين " +
    "للمقارنة."],
  "t.noneS1": ["The pay run is signed off by the General manager.",
    "يوقّع المدير العام كشف الرواتب."],
  "t.noneS2": ["The pay run posts its journal to the accounts.",
    "يُرحِّل كشف الرواتب قيده إلى الحسابات."],
  "t.noneS3": ["Every account then shows here with its debits and " +
    "credits.", "ثم يظهر كل حساب هنا مع مدينه ودائنه."],
  "t.noneWay": ["Open the journals", "افتح القيود"],
  "t.note": ["Built by the engine's trial balance over every posted " +
    "journal. A balance on the wrong side of its account is shown, " +
    "never hidden.", "مبني بميزان المراجعة في المحرك على كل القيود " +
    "المرحَّلة. الرصيد على الجانب المعاكس يُعرض ولا يُخفى."],
  // Periods.
  "p.title": ["Periods and close", "الفترات والإقفال"],
  "p.lede": ["A month is open, soft-closed or closed. Moving one needs a " +
    "reason and a second person to sign it off. A closed month stays " +
    "closed; a late event posts to the next open month, tagged with " +
    "the month it belongs to.",
  "الشهر مفتوح أو مغلق مبدئيًا أو مقفل. نقله يحتاج إلى سبب وتوقيع " +
    "شخص ثانٍ. الشهر المقفل يبقى مقفلًا، والحدث المتأخر يُرحَّل إلى " +
    "أول شهر مفتوح موسومًا بشهره."],
  "p.period": ["Month locks", "أقفال الأشهر"],
  "p.month": ["Month", "الشهر"],
  "p.status": ["State", "الحالة"],
  "p.action": ["Next step", "الخطوة التالية"],
  "p.waiting": ["Waiting for {name}", "بانتظار {name}"],
  "p.asked": ["Asked by {name}: {reason}", "طلب {name}: {reason}"],
  "status.open": ["Open", "مفتوح"],
  "status.soft-closed": ["Soft-closed", "مغلق مبدئيًا"],
  "status.closed": ["Closed", "مقفل"],
  "p.ask.soft-closed": ["Ask to soft-close", "اطلب الإغلاق المبدئي"],
  "p.ask.closed": ["Ask to close", "اطلب الإقفال"],
  "p.ask.open": ["Ask to reopen", "اطلب إعادة الفتح"],
  "p.reason": ["Reason", "السبب"],
  "p.send": ["Send for sign-off", "أرسل للتوقيع"],
  "p.sent": ["Sent to {name} to sign off", "أُرسل إلى {name} للتوقيع"],
  "p.signed": ["Signed off. The month moved.",
    "تم التوقيع. انتقل الشهر."],
  "p.declined": ["Declined. The month stays as it was.",
    "تم الرفض. يبقى الشهر كما هو."],
  "p.history": ["What was decided", "ما تم البت فيه"],
  "p.noHistory": ["Nothing has been asked yet. September and earlier " +
    "are closed; October is open until someone asks to close it.",
  "لم يُطلب شيء بعد. سبتمبر وما قبله مقفلة، وأكتوبر مفتوح حتى يُطلب " +
    "إقفاله."],
  "p.signOff": ["Sign off", "وقّع"],
  "p.decline": ["Decline", "ارفض"],
  "p.declineTitle": ["Decline this period move", "رفض نقل هذه الفترة"],
  "p.declineSubmit": ["Decline the period move", "ارفض نقل الفترة"],
  "p.declineWhy": ["Why are you declining?", "لماذا ترفض؟"],
  "p.final": ["Closed for good", "مقفل نهائيًا"],
  "block.run-unposted": ["Sign off the pay run first: it posts the " +
    "month's pay.", "وقّع كشف الرواتب أولًا: فهو يرحّل رواتب الشهر."],
  "block.file-uncleared": ["Mark the {salaryFile} as paid first: it " +
    "clears the pay.", "علّم الملف كمدفوع أولًا: فهو يسوّي الرواتب."],
  "p.readOnly": ["You can look but not ask.",
    "يمكنك الاطلاع دون الطلب."],
  // The Pay step and the reconciliation.
  "paid.title": ["Mark the {salaryFile} as paid", "علّم الملف كمدفوع"],
  "paid.sub": ["Once the file is uploaded to {payrollBank}, say so " +
    "here. The clearing entry posts and the reconciliation waits for " +
    "the statement.", "بعد رفع الملف إلى {payrollBank} أعلن ذلك هنا. " +
    "يُرحَّل قيد التسوية وتنتظر المطابقة كشف الحساب."],
  "paid.go": ["Mark as paid, uploaded to {payrollBank}",
    "علّمه كمدفوع، مرفوع إلى {payrollBank}"],
  "paid.done": ["Marked as paid by {name} on {date}",
    "علّمه {name} كمدفوع في {date}"],
  "paid.open": ["Open the journal", "افتح القيد"],
  "paid.hr": ["HR marks it once the file is uploaded.",
    "تعلّمه الموارد البشرية بعد رفع الملف."],
  "paid.toast": ["Marked as paid. The clearing journal is posted.",
    "تم التعليم كمدفوع. رُحِّل قيد التسوية."],
  "paid.waitResult": ["Available once the result of the {salaryFile} is " +
    "recorded on the Pay step.", "متاح بعد تسجيل نتيجة الملف في خطوة " +
    "الدفع."],
  "paid.waitRun": ["Available once the General manager signs off " +
    "the pay run.", "متاح بعد توقيع المدير العام على كشف الرواتب."],
  "recon.title": ["In the ledger", "في الدفتر"],
  "recon.notPaid": ["The {salaryFile} is not marked as paid yet. Mark " +
    "it on the Pay step.", "لم يُعلَّم الملف كمدفوع بعد. علّمه في " +
    "خطوة الصرف."],
  "recon.waiting": ["Marked as paid on {date}. Waiting for " +
    "{payrollBank} statement.", "عُلِّم كمدفوع في {date}. بانتظار كشف " +
    "حساب {payrollBank}."],
  "recon.matched": ["The statement matched the {salaryFile}: the " +
    "ledger cleared it.", "طابق الكشف الملف: سوّاه الدفتر."],
  "recon.differs": ["The statement and the {salaryFile} journal " +
    "differ: settle the difference here.", "الكشف وقيد الملف مختلفان: " +
    "عالج الفرق هنا."],
  "recon.open": ["Open the journal", "افتح القيد"],
  "recon.signed": ["Reconciliation signed off", "تم توقيع المطابقة"],
  // Shared.
  "outside.title": ["Not for your seat", "ليست لمقعدك"],
  "loading": ["Loading the ledger", "جارٍ تحميل الدفتر"],
  "exceptions.title": ["Could not post", "تعذّر الترحيل"],
  "exceptions.row": ["{id}: the month is locked or no month is open",
    "{id}: الشهر مقفل أو لا شهر مفتوح"],
  "none": ["None", "لا شيء"],
  "state.waiting": ["{n} waiting for sign-off", "{n} بانتظار التوقيع"],
  "state.upToDate": ["Up to date", "محدَّث"],
  "m.state": ["{n} posting rules", "{n} من قواعد الترحيل"],
  ...MAP_WORDS,
  ...CLAIM_WORDS,
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

/** One word in one language, the tenant's words filled in. */
export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], { ...wordVars(lang), ...vars });
}

export type Say = (key: WordKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}

export const whyWord = (w: Why): WordKey => `why.${w}` as WordKey;
