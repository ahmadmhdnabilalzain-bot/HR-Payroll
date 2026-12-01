import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word on the Bank channel page and its per-line status view, in
 * English and Arabic. The page sends only through the Demo channel: it
 * says so on every screen, names no institution and claims nothing on
 * any institution's behalf. Decisions are worded as sign off, book or
 * decline.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  title: "Bank channel",
  intro: "Send the salary file or a supplier payment batch over a " +
    "connected channel, read the result lines that come back, and see " +
    "each line matched to the file by reference, account and amount.",
  badge: "Demo channel.",
  badgeSub: "This is a demonstration: nothing is sent to anyone and no " +
    "institution is contacted. The result lines come from the demo's " +
    "own rule. A real channel is connected when the client's own " +
    "institution and its file template are known.",
  "na.title": "Not available",
  "na.body": "The bank channel is for HR and the General Manager. Your " +
    "seat does not open it.",
  "tab.label": "Bank channel pages",
  "tab.salary": "Salary file", "tab.supplier": "Supplier batches",
  "tab.layouts": "File layouts",
  "sal.notIssued": "The salary file is not issued yet. It is issued on " +
    "the Pay step, after the final sign-off.",
  "sal.openPay": "Open the Pay step",
  "sal.other": "The salary file went by another route ({via}). Its " +
    "result is recorded on the Pay step.",
  "sal.hrSends": "HR sends the salary file. You can read its status here.",
  "sal.file": "File {name}: {n} payments.",
  "sal.sent": "Sent over the Demo channel in {layout}. Reference {ref}, " +
    "made by the demo.",
  "sal.oldSend": "Sent over the Demo channel before file layouts; its " +
    "status is on the Pay step.",
  "sal.readNote": "The result lines are read into the pay run: a " +
    "rejected or missing line goes to rectification, never an edit of " +
    "the issued file.",
  "form.layout": "File layout",
  "form.reject": "Lines the demo rejects (numbers, optional)",
  "form.drop": "Lines the demo leaves out of its result (optional)",
  "form.extra": "Demo rule: add one line that was never sent",
  "form.short": "Demo rule: say the funds are short",
  "form.send": "Send over the Demo channel",
  "form.read": "Read the result lines",
  "sup.intro": "A supplier batch is sent once it is signed off. One send " +
    "per batch; nothing is taken back.",
  "sup.none": "No batch is signed off and waiting to be paid.",
  "sup.batch": "Batch {ref}",
  "sup.count": "{n} payments",
  "sup.notSent": "Not sent",
  "sup.sentWait": "Sent, result not read",
  "sup.read": "Result read",
  "sup.paidElse": "Marked as paid in Supplier payments",
  "sup.gone": "This batch is not here.",
  "sup.notReady": "This batch cannot be sent: it is not signed off, or a " +
    "payment account changed since the sign-off.",
  "sup.markPaid": "Open the batch in Supplier payments to mark it paid",
  "sup.back": "All supplier batches",
  "res.title": "Status of each line",
  "res.titleSal": "Status of each employee (Demo channel)",
  "res.line": "Line", "res.name": "Paid to", "res.account": "Account",
  "res.amount": "Amount", "res.state": "Status", "res.detail": "Detail",
  "res.notSent": "Not in the file",
  "st.matched": "Matched (demo)",
  "st.rejected": "Rejected (demo)",
  "st.missing": "Missing from the result",
  "st.unexpected": "Unexpected line in the result",
  "st.waiting": "Sent, waiting for the result",
  "note.code": "Code {code}",
  "note.duplicate": "Same line came back twice",
  "note.amount-differs": "The amount differs from the file",
  "note.account-differs": "The account differs from the file",
  "sum.title": "Result in short",
  "sum.counts": "{matched} matched, {rejected} rejected, {missing} " +
    "missing, {unexpected} unexpected.",
  "sum.files": "Payment file: {file} rows; result file: {result} rows " +
    "(header and footer included), in {layout}.",
  "sum.complete": "Every line is matched or rejected and nothing " +
    "unexpected came back.",
  "sum.open": "Not every line is settled: a missing or unexpected line " +
    "needs a person to ask before anything is paid again.",
  "sum.explain": "How the result is matched",
  "sum.failed": "This layout cannot hold one of the lines; nothing was " +
    "written.",
  "rect.open": "{n} employee lines need a rectification.",
  "rect.go": "Start a rectification",
  "audit.see": "See the audit trail",
  "lay.intro": "Each layout says how a file is written for one channel. " +
    "These three are demo layouts and imply no real institution. The " +
    "salary file in the standard format is not changed by them.",
  "lay.sep": "Separator", "lay.fixed": "Fixed width",
  "lay.date": "Date", "lay.amount": "Amount",
  "lay.fils": "Whole fils", "lay.decimal": "Dirhams with two decimals",
  "lay.payment": "Payment record", "lay.result": "Result record",
  "lay.header": "Header", "lay.footer": "Footer",
  "lay.field": "Field", "lay.width": "Width",
  "toast.sent": "Sent over the Demo channel. Nothing left the system.",
  "toast.read": "Result lines read and matched.",
  "ex.title": "Matched result of the file",
  "ex.summary": "Each line of the file is looked for in the result lines " +
    "by its reference, account and amount; all three must agree.",
  "ex.sent": "Lines in the file", "ex.got": "Lines in the result",
  "ex.from": "The issued file and the Demo channel's result",
  "ex.rule": "A line matches only when reference, account and amount " +
    "in fils are all equal; a missing line is never assumed paid.",
  "ex.matched": "Matched", "ex.rejected": "Rejected",
  "ex.missing": "Missing from the result", "ex.total": "File total",
  "ex.unexpected": "Unexpected lines are listed and not added to the " +
    "file total.",
  "ex.scope": "Demo channel, demo rule",
  "tab.status": "Payment status",
  "stat.title": "Payment status",
  "stat.intro": "Demo connector. Each batch sent to the Demo connector, " +
    "its result lines and where each line stands. Nothing is sent from " +
    "this page.",
  "stat.off": "Direct bank payment is off. Payments go by the file " +
    "download, as before.",
  "stat.on": "Direct bank payment is on. This page shows what was " +
    "sent to the Demo connector and what it returned.",
  "stat.turnOn": "Turn on Direct bank payment",
  "stat.turnOff": "Turn off Direct bank payment",
  "stat.none": "No batch has been sent to the Demo connector yet.",
  "stat.salary": "Pay file {name}",
  "stat.stage.drafted": "Not sent yet",
  "stat.stage.sent": "Sent to the Demo connector",
  "stat.stage.received": "Result lines received",
  "stat.stage.matched": "Matched",
  "stat.stage.returned": "Returned lines",
  "stat.counts": "{matched} matched, {returned} returned, {review} in review.",
  "stat.sent": "Sent", "stat.matchedAmt": "Matched",
  "stat.returnedAmt": "Returned",
  "stat.reviewAmt": "In review (not in the total)",
  "stat.sumNote": "Matched and returned lines add up to the sent total.",
  "stat.supplierReturn": "A returned supplier line has no pay-run line to " +
    "correct, so it stays here for review.",
  "stat.reviewNote": "Unexpected lines are listed and not added to the " +
    "total.",
  "stat.why.title": "Batch total",
  "stat.why.summary": "The sum of the lines sent to the Demo connector, " +
    "in fils.",
  "stat.why.total": "Sent total", "stat.why.step": "Lines sent",
  "stat.why.rule": "Demo connector, demo rule. Nothing left the system.",
  "stat.openPerson": "Open the employee record",
  "stat.openBatch": "Open the batch",
};

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

// NEEDS NATIVE REVIEW: the Arabic block below (authored by Claude).
export const AR: Record<WordKey, string> = {
  title: "قناة الدفع البنكية",
  intro: "أرسل ملف الرواتب أو دفعة مدفوعات الموردين عبر قناة متصلة، " +
    "واقرأ أسطر النتيجة العائدة، وشاهد مطابقة كل سطر مع الملف بالمرجع " +
    "والحساب والمبلغ.",
  badge: "القناة التجريبية.",
  badgeSub: "هذا عرض تجريبي: لا يُرسل شيء إلى أحد ولا يُتصل بأي جهة. " +
    "أسطر النتيجة من قاعدة العرض نفسه. تُربط قناة حقيقية عندما تُعرف " +
    "جهة العميل ونموذج ملفها.",
  "na.title": "غير متاح",
  "na.body": "قناة الدفع البنكية لقسم الموارد البشرية والمدير العام. " +
    "مقعدك لا يفتحها.",
  "tab.label": "صفحات قناة الدفع البنكية",
  "tab.salary": "ملف الرواتب", "tab.supplier": "دفعات الموردين",
  "tab.layouts": "تنسيقات الملفات",
  "sal.notIssued": "لم يُصدر ملف الرواتب بعد. يُصدر في خطوة الدفع بعد " +
    "التوقيع النهائي.",
  "sal.openPay": "افتح خطوة الدفع",
  "sal.other": "أُرسل ملف الرواتب بطريق آخر ({via}). نتيجته مسجلة في " +
    "خطوة الدفع.",
  "sal.hrSends": "يرسل قسم الموارد البشرية ملف الرواتب. يمكنك قراءة " +
    "حالته هنا.",
  "sal.file": "الملف {name}: {n} دفعة.",
  "sal.sent": "أُرسل عبر القناة التجريبية بتنسيق {layout}. المرجع {ref} " +
    "من صنع العرض.",
  "sal.oldSend": "أُرسل عبر القناة التجريبية قبل تنسيقات الملفات؛ حالته " +
    "في خطوة الدفع.",
  "sal.readNote": "تُقرأ أسطر النتيجة في دورة الرواتب: السطر المرفوض أو " +
    "المفقود يذهب إلى التصحيح، ولا يُعدَّل الملف الصادر أبداً.",
  "form.layout": "تنسيق الملف",
  "form.reject": "الأسطر التي ترفضها القناة التجريبية (أرقام، اختياري)",
  "form.drop": "الأسطر التي تتركها القناة التجريبية خارج النتيجة " +
    "(اختياري)",
  "form.extra": "قاعدة تجريبية: أضف سطراً لم يُرسل",
  "form.short": "قاعدة تجريبية: اعتبر الرصيد غير كافٍ",
  "form.send": "أرسل عبر القناة التجريبية",
  "form.read": "اقرأ أسطر النتيجة",
  "sup.intro": "تُرسل دفعة الموردين بعد توقيعها. إرسال واحد لكل دفعة؛ " +
    "لا يُسترجع شيء.",
  "sup.none": "لا توجد دفعة موقّعة بانتظار الدفع.",
  "sup.batch": "الدفعة {ref}",
  "sup.count": "{n} دفعة",
  "sup.notSent": "لم تُرسل",
  "sup.sentWait": "أُرسلت، ولم تُقرأ النتيجة",
  "sup.read": "قُرئت النتيجة",
  "sup.paidElse": "سُجّلت كمدفوعة في مدفوعات الموردين",
  "sup.gone": "هذه الدفعة غير موجودة.",
  "sup.notReady": "لا يمكن إرسال هذه الدفعة: لم تُوقَّع، أو تغيّر حساب " +
    "دفع بعد التوقيع.",
  "sup.markPaid": "افتح الدفعة في مدفوعات الموردين لتسجيلها كمدفوعة",
  "sup.back": "كل دفعات الموردين",
  "res.title": "حالة كل سطر",
  "res.titleSal": "حالة كل موظف (القناة التجريبية)",
  "res.line": "السطر", "res.name": "المستفيد", "res.account": "الحساب",
  "res.amount": "المبلغ", "res.state": "الحالة", "res.detail": "التفصيل",
  "res.notSent": "ليس في الملف",
  "st.matched": "مطابق (تجريبي)",
  "st.rejected": "مرفوض (تجريبي)",
  "st.missing": "مفقود من النتيجة",
  "st.unexpected": "سطر غير متوقع في النتيجة",
  "st.waiting": "أُرسل، بانتظار النتيجة",
  "note.code": "الرمز {code}",
  "note.duplicate": "عاد السطر نفسه مرتين",
  "note.amount-differs": "المبلغ يختلف عن الملف",
  "note.account-differs": "الحساب يختلف عن الملف",
  "sum.title": "النتيجة باختصار",
  "sum.counts": "{matched} مطابق، {rejected} مرفوض، {missing} مفقود، " +
    "{unexpected} غير متوقع.",
  "sum.files": "ملف الدفع: {file} صفاً؛ ملف النتيجة: {result} صفاً " +
    "(مع الرأس والتذييل)، بتنسيق {layout}.",
  "sum.complete": "كل سطر مطابق أو مرفوض ولم يعد شيء غير متوقع.",
  "sum.open": "ليست كل الأسطر محسومة: السطر المفقود أو غير المتوقع " +
    "يحتاج شخصاً يسأل قبل أي دفع جديد.",
  "sum.explain": "كيف تُطابق النتيجة",
  "sum.failed": "هذا التنسيق لا يتسع لأحد الأسطر؛ لم يُكتب شيء.",
  "rect.open": "{n} من أسطر الموظفين تحتاج إلى تصحيح.",
  "rect.go": "ابدأ تصحيحاً",
  "audit.see": "اعرض سجل التدقيق",
  "lay.intro": "يحدد كل تنسيق طريقة كتابة الملف لقناة واحدة. هذه " +
    "التنسيقات الثلاثة تجريبية ولا تشير إلى أي جهة حقيقية. ولا تغيّر " +
    "ملف الرواتب بصيغته القياسية.",
  "lay.sep": "الفاصل", "lay.fixed": "عرض ثابت",
  "lay.date": "التاريخ", "lay.amount": "المبلغ",
  "lay.fils": "فلوس كاملة", "lay.decimal": "دراهم بمنزلتين عشريتين",
  "lay.payment": "سجل الدفع", "lay.result": "سجل النتيجة",
  "lay.header": "الرأس", "lay.footer": "التذييل",
  "lay.field": "الحقل", "lay.width": "العرض",
  "toast.sent": "أُرسل عبر القناة التجريبية. لم يخرج شيء من النظام.",
  "toast.read": "قُرئت أسطر النتيجة وطوبقت.",
  "ex.title": "النتيجة المطابقة للملف",
  "ex.summary": "يُبحث عن كل سطر من الملف في أسطر النتيجة بمرجعه وحسابه " +
    "ومبلغه؛ ويجب أن تتفق الثلاثة.",
  "ex.sent": "أسطر الملف", "ex.got": "أسطر النتيجة",
  "ex.from": "الملف الصادر ونتيجة القناة التجريبية",
  "ex.rule": "يطابق السطر فقط عندما يتساوى المرجع والحساب والمبلغ " +
    "بالفلس؛ ولا يُفترض أبداً أن السطر المفقود مدفوع.",
  "ex.matched": "مطابق", "ex.rejected": "مرفوض",
  "ex.missing": "مفقود من النتيجة", "ex.total": "إجمالي الملف",
  "ex.unexpected": "تُعرض الأسطر غير المتوقعة ولا تُضاف إلى إجمالي الملف.",
  "ex.scope": "القناة التجريبية، قاعدة العرض",
  "tab.status": "حالة الدفع",
  "stat.title": "حالة الدفع",
  "stat.intro": "موصل تجريبي. كل دفعة أُرسلت عبر الموصل التجريبي، " +
    "وأسطر نتيجتها، " +
    "وموقع كل سطر. لا يُرسل شيء من هذه الصفحة.",
  "stat.off": "الدفع المباشر عبر البنك متوقف. تسير المدفوعات بتنزيل " +
    "الملف كما كان.",
  "stat.on": "الدفع المباشر عبر البنك مفعّل. تعرض هذه الصفحة ما أُرسل " +
    "إلى الموصل التجريبي وما أعادته.",
  "stat.turnOn": "تفعيل الدفع المباشر عبر البنك",
  "stat.turnOff": "إيقاف الدفع المباشر عبر البنك",
  "stat.none": "لم تُرسل أي دفعة إلى الموصل التجريبي بعد.",
  "stat.salary": "ملف الرواتب {name}",
  "stat.stage.drafted": "لم تُرسل بعد",
  "stat.stage.sent": "أُرسلت إلى الموصل التجريبي",
  "stat.stage.received": "وصلت أسطر النتيجة",
  "stat.stage.matched": "مطابقة",
  "stat.stage.returned": "أسطر مُعادة",
  "stat.counts": "{matched} مطابق، {returned} مُعاد، {review} قيد المراجعة.",
  "stat.sent": "المُرسل", "stat.matchedAmt": "المطابق",
  "stat.returnedAmt": "المُعاد",
  "stat.reviewAmt": "قيد المراجعة (غير داخلة في الإجمالي)",
  "stat.sumNote": "الأسطر المطابقة والمُعادة تساوي إجمالي المُرسل.",
  "stat.supplierReturn": "السطر المُعاد لمورد لا يقابله سطر في تشغيل " +
    "الرواتب لتصحيحه، لذا يبقى هنا للمراجعة.",
  "stat.reviewNote": "تُعرض الأسطر غير المتوقعة ولا تُضاف إلى الإجمالي.",
  "stat.why.title": "إجمالي الدفعة",
  "stat.why.summary": "مجموع الأسطر المُرسلة إلى الموصل التجريبي، " +
    "بالفلس.",
  "stat.why.total": "المُرسل", "stat.why.step": "الأسطر المُرسلة",
  "stat.why.rule": "الموصل التجريبي، قاعدة العرض. لم يغادر شيء النظام.",
  "stat.openPerson": "فتح سجل الموظف",
  "stat.openBatch": "فتح الدفعة",
};

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
