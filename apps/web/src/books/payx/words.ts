// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

type Pair = readonly [en: string, ar: string];

/** The supplier extras' words, English and Arabic together; a test holds
 * that every key has both and that the placeholders agree. */
export const WORDS = {
  "title": ["Supplier extras", "ملحقات الموردين"],
  "lede": ["Foreign-currency supplier bills with the working shown, " +
    "credit notes against bills, and payment files for a signed-off " +
    "batch. Each step waits for a second person to sign it off.",
  "فواتير الموردين بالعملة الأجنبية مع إظهار الحساب، وإشعارات دائنة على " +
    "الفواتير، وملفات دفع لدفعة تم توقيعها. تنتظر كل خطوة شخصًا ثانيًا " +
    "ليوقّعها."],
  "crumb": ["Books", "الدفاتر"],
  "tabs": ["Supplier extras", "ملحقات الموردين"],
  "tab.fx": ["Foreign-currency bills", "فواتير بعملة أجنبية"],
  "tab.credit": ["Credit notes", "الإشعارات الدائنة"],
  "tab.files": ["Payment files", "ملفات الدفع"],
  "loading": ["Loading supplier extras", "جارٍ تحميل ملحقات الموردين"],
  "cancel": ["Cancel", "إلغاء"],
  "waitsOther": ["Waits for a second person to sign it off.",
    "بانتظار شخص ثانٍ ليوقّعه."],
  "decide.reason": ["Reason (needed to decline)",
    "السبب (مطلوب عند الرفض)"],
  "decide.sign": ["Sign off", "وقّع"],
  "decide.decline": ["Decline", "ارفض"],
  "state.waiting": ["Waiting for sign-off", "بانتظار التوقيع"],
  "state.signed": ["Signed off", "موقَّع"],
  "state.declined": ["Declined", "مرفوض"],
  // Foreign bills: the form.
  "form.title": ["New foreign-currency bill", "فاتورة جديدة بعملة أجنبية"],
  "form.rateNote": ["The rate is typed by a person: it is the company's " +
    "own, with its source and date. It is not an official rate. VAT is " +
    "entered in AED as the document shows it.",
  "يُدخل السعر شخص: هو سعر الشركة نفسها مع مصدره وتاريخه، وليس سعرًا " +
    "رسميًا. تُدخل ضريبة القيمة المضافة بالدرهم كما تظهر في المستند."],
  "form.supplier": ["Supplier", "المورّد"],
  "form.pick": ["Choose", "اختر"],
  "form.number": ["Bill number", "رقم الفاتورة"],
  "form.issue": ["Issue date", "تاريخ الإصدار"],
  "form.due": ["Due date", "تاريخ الاستحقاق"],
  "form.currency": ["Currency", "العملة"],
  "form.rate": ["Rate: AED for one {cur}", "السعر: درهم مقابل {cur} واحد"],
  "form.source": ["Where the rate comes from (text)",
    "مصدر السعر (نص)"],
  "form.rateDate": ["Date of the rate", "تاريخ السعر"],
  "form.lines": ["Lines", "البنود"],
  "form.desc": ["What it is", "الوصف"],
  "form.foreign": ["Net in {cur}", "الصافي بـ {cur}"],
  "form.vat": ["VAT in AED, as the document shows",
    "الضريبة بالدرهم كما في المستند"],
  "form.account": ["Expense account", "حساب المصروف"],
  "form.add": ["Add a line", "أضف بندًا"],
  "form.remove": ["Remove line {n}", "احذف البند {n}"],
  "form.send": ["Send for sign-off", "أرسل للتوقيع"],
  // The working.
  "work.title": ["The conversion, line by line",
    "التحويل بندًا بندًا"],
  "work.line": ["Line", "البند"],
  "work.foreign": ["Foreign amount", "المبلغ الأجنبي"],
  "work.rate": ["Rate", "السعر"],
  "work.aed": ["AED", "بالدرهم"],
  "work.vat": ["VAT, as the document shows", "الضريبة كما في المستند"],
  "work.total": ["Total posted", "الإجمالي المرحَّل"],
  "work.exact": ["The lines add up to the total conversion exactly.",
    "تجمع البنود إلى إجمالي التحويل تمامًا."],
  "work.tie": ["The total is converted once, rounded half up. A few fils " +
    "of rounding difference are given to the largest line ({line}), so " +
    "the lines add up to the total.",
  "يُحوَّل الإجمالي مرة واحدة بالتقريب إلى الأعلى عند النصف. يُسند فرق " +
    "التقريب البسيط إلى أكبر بند ({line}) لتجمع البنود إلى الإجمالي."],
  // Foreign bills: the list.
  "list.title": ["Foreign-currency bills", "الفواتير بعملة أجنبية"],
  "list.none": ["No foreign-currency bill has been entered.",
    "لم تُدخل أي فاتورة بعملة أجنبية."],
  "row.rate": ["{cur}, rate {rate} (source: {source}, {date})",
    "{cur}، السعر {rate} (المصدر: {source}، {date})"],
  "row.owed": ["Owed now:", "المستحق الآن:"],
  "row.declined": ["Declined: {reason}", "مرفوض: {reason}"],
  "row.showWork": ["Show the working", "أظهر الحساب"],
  "row.hideWork": ["Hide the working", "أخفِ الحساب"],
  // Payment and the exchange difference.
  "pay.open": ["Record a payment", "سجّل دفعة"],
  "pay.title": ["Payment on bill {number}", "دفعة على الفاتورة {number}"],
  "pay.note": ["Enter what was paid in the bill's currency and the rate " +
    "the payment was made at. A different rate gives an exchange " +
    "difference, posted to its own account.",
  "أدخل ما دُفع بعملة الفاتورة والسعر الذي تمت به الدفعة. السعر المختلف " +
    "يعطي فرق صرف يُرحَّل إلى حسابه الخاص."],
  "pay.amount": ["Paid, in {cur}", "المدفوع بـ {cur}"],
  "pay.rate": ["Rate at payment (AED for one unit)",
    "سعر الدفع (درهم للوحدة)"],
  "pay.save": ["Record the payment", "سجّل الدفعة"],
  "pay.preview.loss": ["Exchange loss:", "خسارة صرف:"],
  "pay.preview.gain": ["Exchange gain:", "ربح صرف:"],
  "pay.preview.none": ["No exchange difference.", "لا فرق صرف."],
  "diff.title": ["Exchange differences", "فروقات الصرف"],
  "diff.note": ["Realised on payment: AED paid less the AED the books " +
    "held for that part. A loss is a debit and a gain a credit to the " +
    "Exchange differences account.",
  "تتحقق عند الدفع: الدرهم المدفوع ناقص الدرهم المسجل في الدفاتر لذلك " +
    "الجزء. الخسارة مدين والربح دائن في حساب فروقات أسعار الصرف."],
  "diff.none": ["No payment has been recorded on a foreign bill.",
    "لم تُسجَّل أي دفعة على فاتورة أجنبية."],
  "diff.row": ["Paid at {rate} (source: {source})",
    "دُفع بسعر {rate} (المصدر: {source})"],
  "diff.loss": ["Loss", "خسارة"],
  "diff.gain": ["Gain", "ربح"],
  // Credit notes.
  "cn.form": ["New credit note", "إشعار دائن جديد"],
  "cn.note": ["A credit note names the bill it comes from and cannot " +
    "take more than is still owed. The VAT is taken back in the same " +
    "share as the amount.",
  "يذكر الإشعار الدائن الفاتورة التي يخصها ولا يتجاوز المتبقي المستحق. " +
    "تُسترد الضريبة بالنسبة نفسها."],
  "cn.bill": ["Bill", "الفاتورة"],
  "cn.room": ["Most it can take:", "أقصى ما يمكن خصمه:"],
  "cn.number": ["Credit note number", "رقم الإشعار الدائن"],
  "cn.amount": ["Amount in AED, VAT included",
    "المبلغ بالدرهم شاملًا الضريبة"],
  "cn.amountFx": ["Net amount in {cur}", "المبلغ الصافي بـ {cur}"],
  "cn.reason": ["Reason", "السبب"],
  "cn.send": ["Send for sign-off", "أرسل للتوقيع"],
  "cn.list": ["Credit notes", "الإشعارات الدائنة"],
  "cn.none": ["No credit note has been entered.",
    "لم يُدخل أي إشعار دائن."],
  "cn.against": ["Against bill {bill}, {date}",
    "على الفاتورة {bill}، {date}"],
  "cn.vat": ["VAT taken back", "الضريبة المستردة"],
  "owed.title": ["What is owed on each bill", "المستحق على كل فاتورة"],
  "owed.note": ["Owed is the bill, less signed-off credit notes, less " +
    "what a paid batch settled.",
  "المستحق هو الفاتورة ناقص الإشعارات الدائنة الموقعة ناقص ما سددته " +
    "دفعة مدفوعة."],
  "owed.none": ["No booked bill yet.", "لا توجد فاتورة مسجلة بعد."],
  "owed.row": ["Bill less credit notes:", "الفاتورة ناقص الإشعارات:"],
  "owed.over": ["A batch paid this bill before the credit note was " +
    "signed: the supplier owes the difference back.",
  "سددت دفعة هذه الفاتورة قبل توقيع الإشعار الدائن: على المورّد رد " +
    "الفرق."],
  // Payment files.
  "files.title": ["Payment files", "ملفات الدفع"],
  "files.note": ["A file is a proposal to take to the company's own " +
    "bank. This product does not say any bank accepts it. It can be made " +
    "only from a batch that has been signed off.",
  "الملف مقترح يُحمل إلى بنك الشركة نفسه. لا يذكر هذا المنتج أن أي بنك " +
    "يقبله. لا يُنشأ إلا من دفعة تم توقيعها."],
  "files.none": ["No batch has been signed off yet.",
    "لم تُوقَّع أي دفعة بعد."],
  "files.batch": ["Batch", "الدفعة"],
  "files.layout": ["Layout", "الصيغة"],
  "files.total": ["Batch total:", "إجمالي الدفعة:"],
  "files.lines": ["{n} lines", "{n} سطرًا"],
  "files.missing": ["No usable payment account for: {names}. They are " +
    "left out of the file.",
  "لا حساب دفع صالح لـ: {names}. استُبعدوا من الملف."],
  "files.credited": ["A credit note is signed off against: {bills}. The " +
    "batch line is the bill as signed; check what is owed first.",
  "يوجد إشعار دائن موقّع على: {bills}. سطر الدفعة هو الفاتورة كما " +
    "وُقّعت؛ راجع المستحق أولًا."],
  "files.preview": ["Preview", "المعاينة"],
  "files.ibans": ["The preview cuts each account number to its last " +
    "four digits; the file holds the whole number.",
  "تقتصر المعاينة على آخر أربعة أرقام من كل حساب؛ أما الملف فيحمل الرقم " +
    "كاملًا."],
  "files.hidden": ["Amounts are hidden. Show amounts to make the file.",
    "المبالغ مخفية. أظهر المبالغ لإنشاء الملف."],
  "files.download": ["Make and download the file",
    "أنشئ الملف ونزّله"],
  "files.made": ["File {name} made", "أُنشئ الملف {name}"],
  // Explain drawers.
  "ex.scope": ["Supplier payables, books of the company",
    "ذمم الموردين، دفاتر الشركة"],
  "ex.round": ["Each conversion is foreign amount times rate, rounded " +
    "half up to the fil. The total is converted once; the rounding " +
    "difference goes to the largest line.",
  "كل تحويل هو المبلغ الأجنبي مضروبًا في السعر ومقرّبًا إلى الأعلى عند " +
    "النصف إلى الفلس. يُحوَّل الإجمالي مرة واحدة ويُسند فرق التقريب إلى " +
    "أكبر بند."],
  "ex.round.src": ["The company's own rounding rule",
    "قاعدة التقريب الخاصة بالشركة"],
  "ex.rate": ["Rate", "السعر"],
  "ex.rate.from": ["Typed by a person: {source}, {date}",
    "أدخله شخص: {source}، {date}"],
  "ex.rate.own": ["The rate is the company's own and is not an " +
    "official rate.", "السعر خاص بالشركة وليس سعرًا رسميًا."],
  "ex.foreign": ["Foreign total", "الإجمالي الأجنبي"],
  "ex.foreign.from": ["Bill {number}", "الفاتورة {number}"],
  "ex.conv.title": ["Conversion of bill {number}",
    "تحويل الفاتورة {number}"],
  "ex.conv.summary": ["Each line in {cur} times the typed rate {rate} " +
    "gives AED; the VAT is in AED as the document shows; the total is " +
    "what posts.",
  "كل بند بـ {cur} مضروبًا في السعر المُدخل {rate} يعطي الدرهم؛ " +
    "والضريبة بالدرهم كما في المستند؛ والإجمالي هو ما يُرحَّل."],
  "ex.conv.result": ["AED that posts", "الدرهم المرحَّل"],
  "ex.line": ["Line {n}: {foreign} at {rate}",
    "البند {n}: {foreign} بسعر {rate}"],
  "ex.tie": ["Rounding difference given to the largest line",
    "فرق التقريب المسند إلى أكبر بند"],
  "ex.net": ["Net in AED (the total converted once)",
    "الصافي بالدرهم (الإجمالي محوَّلًا مرة واحدة)"],
  "ex.net.again": ["Net in AED", "الصافي بالدرهم"],
  "ex.vat": ["VAT, as the document shows", "الضريبة كما في المستند"],
  "ex.gross": ["Total in AED", "الإجمالي بالدرهم"],
  "ex.notcomputed.vat": ["The VAT is taken from the document as typed; " +
    "it is not worked out from the rate.",
  "تؤخذ الضريبة من المستند كما أُدخلت؛ ولا تُحسب من السعر."],
  "ex.owed.title": ["Owed on bill {number}", "المستحق على الفاتورة {number}"],
  "ex.owed.summary": ["The bill, less signed-off credit notes, less " +
    "payments.", "الفاتورة ناقص الإشعارات الدائنة الموقعة ناقص الدفعات."],
  "ex.owed.result": ["Owed now", "المستحق الآن"],
  "ex.owed.in": ["Bill in AED", "الفاتورة بالدرهم"],
  "ex.owed.from": ["Signed-off foreign bill", "فاتورة أجنبية موقعة"],
  "ex.owed.fromAp": ["Booked supplier bill", "فاتورة مورّد مسجلة"],
  "ex.owed.rule": ["Owed is the bill less signed-off credit notes less " +
    "payments. A note waiting for sign-off changes nothing yet.",
  "المستحق هو الفاتورة ناقص الإشعارات الموقعة ناقص الدفعات. الإشعار " +
    "المنتظر للتوقيع لا يغيّر شيئًا بعد."],
  "ex.owed.credit": ["Credit note for {foreign}", "إشعار دائن بقيمة {foreign}"],
  "ex.owed.pay": ["Payment of {foreign} (at the rate booked)",
    "دفعة بقيمة {foreign} (بالسعر المسجل)"],
  "ex.owed.credits": ["Signed-off credit notes",
    "الإشعارات الدائنة الموقعة"],
  "ex.owed.paid": ["Settled by a paid batch", "المسدد بدفعة مدفوعة"],
  "ex.owed.not": ["Exchange differences are not in what is owed: they " +
    "are posted when the payment is made.",
  "فروقات الصرف ليست ضمن المستحق: تُرحَّل عند الدفع."],
  "ex.credit.title": ["Credit note {number}", "الإشعار الدائن {number}"],
  "ex.credit.summary": ["The VAT taken back is the bill's VAT in the " +
    "same share as the credit note is of the bill.",
  "الضريبة المستردة هي ضريبة الفاتورة بنسبة الإشعار إلى الفاتورة."],
  "ex.credit.result": ["Net taken back", "الصافي المسترد"],
  "ex.credit.in": ["Against bill", "على الفاتورة"],
  "ex.credit.from": ["The bill it names", "الفاتورة المذكورة"],
  "ex.credit.rule": ["VAT reversed pro rata, rounded half up; the net " +
    "is spread over the bill's expense accounts by their size.",
  "تُسترد الضريبة بالنسبة والتقريب إلى الأعلى عند النصف؛ ويُوزَّع " +
    "الصافي على حسابات مصروف الفاتورة بحسب حجمها."],
  "ex.credit.gross": ["Credit note in AED, VAT included",
    "الإشعار الدائن بالدرهم شاملًا الضريبة"],
  "ex.credit.vat": ["VAT taken back", "الضريبة المستردة"],
  "ex.diff.title": ["Exchange difference on bill {number}",
    "فرق الصرف على الفاتورة {number}"],
  "ex.diff.loss": ["More AED was paid than the books held: a loss.",
    "دُفع درهم أكثر مما في الدفاتر: خسارة."],
  "ex.diff.gain": ["Less AED was paid than the books held: a gain.",
    "دُفع درهم أقل مما في الدفاتر: ربح."],
  "ex.diff.none": ["The same AED as the books held: no difference.",
    "الدرهم نفسه كما في الدفاتر: لا فرق."],
  "ex.diff.label.loss": ["Exchange loss", "خسارة صرف"],
  "ex.diff.label.gain": ["Exchange gain", "ربح صرف"],
  "ex.diff.label.none": ["Exchange difference", "فرق الصرف"],
  "ex.diff.rule": ["Paid AED less the AED the books held for that part. " +
    "Positive is a loss (a debit), negative a gain (a credit).",
  "الدرهم المدفوع ناقص الدرهم المسجل لذلك الجزء. الموجب خسارة (مدين) " +
    "والسالب ربح (دائن)."],
  "ex.diff.paid": ["Paid: {foreign} at the payment rate",
    "المدفوع: {foreign} بسعر الدفع"],
  "ex.diff.booked": ["The AED the books held for that part",
    "الدرهم المسجل في الدفاتر لذلك الجزء"],
  "ex.diff.account": ["Posted to account 6990, Exchange differences.",
    "يُرحَّل إلى الحساب 6990، فروقات أسعار الصرف."],
  // Why a step was refused.
  "why.dup-id": ["This step was already entered.",
    "أُدخلت هذه الخطوة من قبل."],
  "why.no-supplier": ["Choose the supplier.", "اختر المورّد."],
  "why.no-number": ["Enter the number on the document.",
    "أدخل الرقم الوارد في المستند."],
  "why.bad-date": ["A date is missing or not a real date.",
    "تاريخ ناقص أو غير صحيح."],
  "why.bad-currency": ["Choose a foreign currency (not AED).",
    "اختر عملة أجنبية (غير الدرهم)."],
  "why.bad-rate": ["The rate must be a number with at most six decimals.",
    "يجب أن يكون السعر رقمًا بحد أقصى ست خانات عشرية."],
  "why.not-positive": ["The rate must be above zero.",
    "يجب أن يكون السعر أكبر من صفر."],
  "why.too-large": ["The rate is larger than the limit.",
    "السعر أكبر من الحد المسموح."],
  "why.no-rate-source": ["Say where the rate comes from.",
    "اذكر مصدر السعر."],
  "why.no-lines": ["Add at least one line.", "أضف بندًا واحدًا على الأقل."],
  "why.no-description": ["Every line needs a description.",
    "يحتاج كل بند إلى وصف."],
  "why.bad-amount": ["An amount is missing or not valid.",
    "مبلغ ناقص أو غير صالح."],
  "why.bad-account": ["Choose an expense account for every line.",
    "اختر حساب مصروف لكل بند."],
  "why.dup-bill": ["This supplier's bill number is already entered.",
    "رقم فاتورة هذا المورّد أُدخل من قبل."],
  "why.no-bill": ["That bill is not in the books.",
    "هذه الفاتورة غير موجودة في الدفاتر."],
  "why.decided": ["This step is already decided.",
    "تم البت في هذه الخطوة."],
  "why.same-person": ["A second person must sign this off, not the one " +
    "who made it.", "يجب أن يوقّع شخص ثانٍ، لا من أنشأها."],
  "why.no-reason": ["A reason is needed.", "السبب مطلوب."],
  "why.not-signed": ["The bill must be signed off first.",
    "يجب توقيع الفاتورة أولًا."],
  "why.over-remaining": ["That is more than is still owed on the bill.",
    "هذا أكثر من المتبقي المستحق على الفاتورة."],
  "why.no-base": ["The bill could not be found.",
    "تعذّر العثور على الفاتورة."],
  "why.no-credit": ["That credit note is not in the books.",
    "هذا الإشعار الدائن غير موجود في الدفاتر."],
  "why.no-batch": ["Choose a batch.", "اختر دفعة."],
  "why.no-layout": ["Choose a layout.", "اختر صيغة."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;
export type Say = (key: WordKey, vars?: Vars) => string;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}

export const whyWord = (w: string): WordKey => `why.${w}` as WordKey;
