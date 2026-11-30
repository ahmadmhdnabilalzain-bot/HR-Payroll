import { useLocale } from "../../i18n/LocaleProvider";
import { wordVars } from "../../tenant/tenant";

/**
 * Every word of the pay run's chain and the pay file's life, in
 * English and Arabic, here and not in the shared catalogue (the module
 * owns its own text). Decisions are "sign off", "check", "send back",
 * never "approved". Nothing here claims a file was accepted or a rule
 * was met: it records what a named person typed.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and
// checked by the advisor method, not native reviewed.
export const EN = {
  "who.nobody": "No one holds the Finance seat",
  when: "{date} at {time}",
  "link.item": "History, owner and next step",
  "chain.label": "Who signs off the pay run",
  "chain.hr-finance-gm": "HR prepares, Finance checks, the General " +
    "Manager signs off",
  "chain.hr-gm": "HR prepares, the General Manager signs off",
  "row.prepared": "Prepared by HR",
  "row.checked": "Checked by Finance",
  "row.waitFinance": "Waiting for Finance",
  "row.sentBack": "Sent back by Finance",
  "row.signed": "Signed off",
  "row.waitFinal": "Waiting for the General Manager",
  "row.notYet": "Not yet",
  "act.check": "Check the pay run",
  "act.sendBack": "Send back to HR",
  "act.undoCheck": "Take back my check",
  "act.resend": "Send to Finance again",
  "act.issue": "Issue the {salaryFile}",
  "issue.title": "Issue the {salaryFile}?",
  "issue.text": "{people} people. Once issued, the file is not taken back. " +
    "A change after that is a rectification. Total:",
  "issue.go": "Issue now",
  "issue.cancel": "Not yet",
  "act.issueAgain": "Try to issue a second file",
  "act.submit": "Record where it went",
  "act.result": "Record the result",
  "act.close": "Close the pay run",
  "check.title": "Finance check of the pay run",
  "check.sub": "HR prepared the {month} run. Finance checks the totals, " +
    "then the General Manager gives the final sign-off.",
  "check.stWait": "Waiting for Finance", "check.stChecked": "Checked",
  "check.stBack": "Sent back",
  "check.figures": "What you are checking",
  "check.net": "Net pay to {n} people",
  "check.file": "In the file, {n} people",
  "check.allChecked": "Every check is reviewed.",
  "check.openChecks": "{n} checks are not reviewed yet.",
  "check.reason": "Reason, if you send it back",
  "check.open": "Open the pay run",
  "why.off": "This company's chain has no Finance step.",
  "why.signed": "The General Manager has signed off. A check is not " +
    "changed after that.",
  "why.issued": "The {salaryFile} is issued. Nothing is taken back now.",
  "locked.issued": "The file is issued: use a rectification.",
  "locked.go": "Open Other payments",
  "why.same": "You prepared or signed an earlier step. A different " +
    "person checks.",
  "why.done": "The run is already checked.",
  "why.seat": "Only the Finance seat checks the run.",
  "why.notNext": "It is not your step yet.",
  "why.notSigned": "The General Manager signs the run off first.",
  "why.issuerSigned": "A person who checked or signed off the run does " +
    "not issue its file.",
  "why.closerIssued": "The person who issued the file does not close " +
    "the run.",
  "why.notLedger": "Mark the file as paid in the books first.",
  "why.notRecon": "The statement match is not signed off yet.",
  "why.rejectedOpen": "Some returned lines are not paid yet.",
  "why.noResult": "Record the result first.",
  "toast.checked": "Checked. It waits for the General Manager.",
  "toast.sentBack": "Sent back to HR with your reason.",
  "toast.issued": "File issued. It is not taken back.",
  "toast.submitted": "Recorded where the file went.",
  "toast.result": "Result recorded.",
  "toast.closed": "The pay run is closed.",
  "life.title": "The file's life",
  "life.sub": "One file for the run. Each step names who and when. After " +
    "the file is issued nothing is taken back: a change is a " +
    "rectification.",
  "life.issued": "File issued",
  "life.notIssued": "Not issued yet",
  "life.issuedBy": "{name}, {when}: {file}",
  "life.submitted": "Submitted",
  "life.notYet": "Not yet",
  "life.submittedBy": "{name}, {when}, by {via}",
  "life.result": "Paid or returned",
  "life.resultBy": "{name}, {when}: {paid} paid, {back} returned",
  "life.reconciled": "Reconciled",
  "life.reconciledYes": "The statement match is signed off.",
  "life.reconciledNo": "Waiting for the statement match.",
  "life.openRecon": "Open the statement match",
  "life.closed": "Closed",
  "life.closedBy": "{name}, {when}",
  "life.noRecall": "Once issued, the file is not taken back.",
  "life.noRecallDone": "The file is issued and is not taken back. A " +
    "change is a rectification, never an edit of the run.",
  "life.refused": "Refused: the file {file} already exists for this run.",
  "life.open": "{n} returned lines are not paid yet.",
  "life.rectify": "Pay them as a rectification",
  "via.demo": "Demo channel",
  "demo.badge": "Demo channel.",
  "demo.sub": "This is a demonstration: nothing is sent to anyone and " +
    "no institution is contacted. A real channel is connected later, " +
    "from the institution's own file template or connection details.",
  "demo.rejectLabel": "Lines the demo returns (numbers, optional)",
  "demo.shortLabel": "Demo rule: say the funds are short",
  "demo.layoutLabel": "File layout",
  "demo.send": "Send through the Demo channel",
  "demo.sent": "Sent through the Demo channel. Reference {ref}, made by " +
    "the demo. The payments are not paid yet.",
  "demo.read": "Read the Demo channel's status",
  "funds.title": "Funds confirmation",
  "funds.none": "Not asked yet.",
  "funds.unknown": "Not known. Nothing here can see the payer's " +
    "account: confirm the funds yourself before the file is uploaded.",
  "funds.confirmed": "Confirmed by the demo rule. This is not a check " +
    "of a real account.",
  "funds.insufficient": "Short, by the demo rule. This is not a check " +
    "of a real account.",
  "status.title": "Status of each payment (Demo channel)",
  "status.line": "Line", "status.name": "Name", "status.amount": "Amount",
  "status.state": "Status", "status.reason": "Reason",
  "line.waiting": "Received by the demo, not paid yet",
  "line.paid": "Paid (demo)", "line.returned": "Returned (demo)",
  "toast.demoSent": "Sent through the Demo channel. Nothing left the " +
    "system.",
  "toast.demoRead": "Demo status read.",
  "via.portal": "Portal", "via.email": "Email",
  "via.host": "Host to host", "via.exchange": "Exchange house",
  "sub.via": "Where it went", "sub.ref": "Reference you were given",
  "res.title": "Record the result",
  "res.sub": "Every line is paid unless you mark it returned. Type the " +
    "lines returned, or paste the institution's list.",
  "res.line": "A returned line", "res.choose": "Choose a line",
  "res.why": "Why it came back", "res.add": "Mark it returned",
  "res.paste": "Or paste a list: line, paid or returned, reason",
  "res.read": "Read the list",
  "res.bad": "{n} rows were not understood and were left out.",
  "setup.title": "Who signs off a payment run",
  "setup.sub": "The pay run and Other payments each follow a chain. " +
    "Each step is a different person. The General Manager changes it, " +
    "and each change is audited.",
  "setup.run": "Pay run", "setup.other": "Other payments",
  "setup.saved": "Saved. A run already signed off keeps its chain.",
  "setup.locked": "The current run is signed off. Its chain does not " +
    "change; the new one applies to the next run.",
  "setup.gm": "Only the General Manager changes this.",
  "approve.waitFinance": "Waiting for Finance: {name} checks the run " +
    "before the General Manager signs it off.",
  "approve.openCheck": "Open the Finance check",
  "na.title": "Not available",
  "na.body": "The Finance check is for the Finance seat, HR and the " +
    "General Manager.",
};

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "who.nobody": "لا أحد يشغل مقعد المالية",
  when: "{date} الساعة {time}",
  "link.item": "السجل والمسؤول والخطوة التالية",
  "chain.label": "من يوقّع كشف الرواتب",
  "chain.hr-finance-gm": "الموارد البشرية تُعدّ، والمالية تراجع، والمدير " +
    "العام يوقّع",
  "chain.hr-gm": "الموارد البشرية تُعدّ، والمدير العام يوقّع",
  "row.prepared": "أعدّته الموارد البشرية",
  "row.checked": "راجعته المالية",
  "row.waitFinance": "بانتظار المالية",
  "row.sentBack": "أعادته المالية",
  "row.signed": "تم التوقيع",
  "row.waitFinal": "بانتظار المدير العام",
  "row.notYet": "ليس بعد",
  "act.check": "راجع كشف الرواتب",
  "act.sendBack": "أعده إلى الموارد البشرية",
  "act.undoCheck": "تراجع عن مراجعتي",
  "act.resend": "أرسله إلى المالية مرة أخرى",
  "act.issue": "أصدر {salaryFile}",
  "issue.title": "إصدار {salaryFile}؟",
  "issue.text": "{people} أشخاص. بعد الإصدار لا يُسترجع الملف، وأي " +
    "تغيير بعده يكون تصحيحًا. الإجمالي:",
  "issue.go": "أصدر الآن",
  "issue.cancel": "ليس بعد",
  "act.issueAgain": "حاول إصدار ملف ثانٍ",
  "act.submit": "سجّل وجهته",
  "act.result": "سجّل النتيجة",
  "act.close": "أغلق كشف الرواتب",
  "check.stWait": "بانتظار المالية", "check.stChecked": "تمت المراجعة",
  "check.stBack": "أُعيد",
  "check.title": "مراجعة المالية لكشف الرواتب",
  "check.sub": "أعدّت الموارد البشرية كشف {month}. تراجع المالية " +
    "المجاميع، ثم يعطي المدير العام التوقيع النهائي.",
  "check.figures": "ما تراجعه",
  "check.net": "صافي الرواتب لـ {n} شخصاً",
  "check.file": "في الملف {n} شخصاً",
  "check.allChecked": "كل الفحوص روجعت.",
  "check.openChecks": "{n} فحصاً لم يُراجع بعد.",
  "check.reason": "السبب إن أعدته",
  "check.open": "افتح كشف الرواتب",
  "why.off": "سلسلة هذه الشركة بلا خطوة مالية.",
  "why.signed": "وقّع المدير العام. لا تتغير المراجعة بعد ذلك.",
  "why.issued": "صدر {salaryFile}. لا يُسترجع شيء الآن.",
  "locked.issued": "صدر الملف: استعمل التصحيح.",
  "locked.go": "افتح الدفعات الأخرى",
  "why.same": "أعددت أو وقّعت خطوة سابقة. يراجع شخص آخر.",
  "why.done": "تمت مراجعة الكشف.",
  "why.seat": "مقعد المالية وحده يراجع الكشف.",
  "why.notNext": "ليست خطوتك بعد.",
  "why.notSigned": "يوقّع المدير العام الكشف أولاً.",
  "why.issuerSigned": "من راجع الكشف أو وقّعه لا يُصدر ملفه.",
  "why.closerIssued": "من أصدر الملف لا يغلق الكشف.",
  "why.notLedger": "علّم الملف كمدفوع في الدفاتر أولاً.",
  "why.notRecon": "لم يُوقَّع تطابق الكشف بعد.",
  "why.rejectedOpen": "بعض الأسطر المُعادة لم تُدفع بعد.",
  "why.noResult": "سجّل النتيجة أولاً.",
  "toast.checked": "تمت المراجعة. بانتظار المدير العام.",
  "toast.sentBack": "أُعيد إلى الموارد البشرية مع سببك.",
  "toast.issued": "صدر الملف. لا يُسترجع.",
  "toast.submitted": "سُجّلت وجهة الملف.",
  "toast.result": "سُجّلت النتيجة.",
  "toast.closed": "أُغلق كشف الرواتب.",
  "life.title": "حياة الملف",
  "life.sub": "ملف واحد للكشف. كل خطوة تذكر من ومتى. بعد الإصدار لا " +
    "يُسترجع شيء: التغيير تصحيح.",
  "life.issued": "صدر الملف",
  "life.notIssued": "لم يصدر بعد",
  "life.issuedBy": "{name}، {when}: {file}",
  "life.submitted": "أُرسل",
  "life.notYet": "ليس بعد",
  "life.submittedBy": "{name}، {when}، عبر {via}",
  "life.result": "مدفوع أو مُعاد",
  "life.resultBy": "{name}، {when}: {paid} مدفوعاً، {back} مُعاداً",
  "life.reconciled": "مطابق",
  "life.reconciledYes": "تم توقيع تطابق الكشف.",
  "life.reconciledNo": "بانتظار تطابق الكشف.",
  "life.openRecon": "افتح تطابق الكشف",
  "life.closed": "مُغلق",
  "life.closedBy": "{name}، {when}",
  "life.noRecall": "بعد الإصدار لا يُسترجع الملف.",
  "life.noRecallDone": "صدر الملف ولا يُسترجع. التغيير تصحيح، لا تعديل " +
    "للكشف.",
  "life.refused": "رُفض: الملف {file} موجود لهذا الكشف.",
  "life.open": "{n} أسطر مُعادة لم تُدفع بعد.",
  "life.rectify": "ادفعها كتصحيح",
  "via.demo": "القناة التجريبية",
  "demo.badge": "القناة التجريبية.",
  "demo.sub": "هذا عرض تجريبي: لا يُرسل شيء إلى أحد ولا يُتصل بأي جهة. " +
    "تُربط القناة الحقيقية لاحقاً من نموذج ملف الجهة أو بيانات اتصالها.",
  "demo.rejectLabel": "الأسطر التي تعيدها القناة التجريبية (أرقام، اختياري)",
  "demo.shortLabel": "قاعدة تجريبية: اعتبر الرصيد غير كافٍ",
  "demo.layoutLabel": "تنسيق الملف",
  "demo.send": "أرسل عبر القناة التجريبية",
  "demo.sent": "أُرسل عبر القناة التجريبية. المرجع {ref} من صنع العرض. " +
    "الدفعات لم تُدفع بعد.",
  "demo.read": "اقرأ حالة القناة التجريبية",
  "funds.title": "تأكيد الرصيد",
  "funds.none": "لم يُطلب بعد.",
  "funds.unknown": "غير معروف. لا يرى النظام حساب الدافع هنا: تأكد من " +
    "الرصيد بنفسك قبل رفع الملف.",
  "funds.confirmed": "مؤكد بالقاعدة التجريبية. هذا ليس فحصاً لحساب حقيقي.",
  "funds.insufficient": "غير كافٍ بالقاعدة التجريبية. هذا ليس فحصاً " +
    "لحساب حقيقي.",
  "status.title": "حالة كل دفعة (القناة التجريبية)",
  "status.line": "السطر", "status.name": "الاسم", "status.amount": "المبلغ",
  "status.state": "الحالة", "status.reason": "السبب",
  "line.waiting": "استلمها العرض، لم تُدفع بعد",
  "line.paid": "مدفوع (تجريبي)", "line.returned": "مُعاد (تجريبي)",
  "toast.demoSent": "أُرسل عبر القناة التجريبية. لم يخرج شيء من النظام.",
  "toast.demoRead": "قُرئت حالة القناة التجريبية.",
  "via.portal": "البوابة", "via.email": "البريد",
  "via.host": "ربط مباشر", "via.exchange": "شركة صرافة",
  "sub.via": "أين أُرسل", "sub.ref": "المرجع الذي أُعطيته",
  "res.title": "سجّل النتيجة",
  "res.sub": "كل سطر مدفوع ما لم تعلّمه مُعاداً. اكتب الأسطر المُعادة " +
    "أو الصق قائمة الجهة.",
  "res.line": "سطر مُعاد", "res.choose": "اختر سطراً",
  "res.why": "سبب الإعادة", "res.add": "علّمه مُعاداً",
  "res.paste": "أو الصق قائمة: السطر، مدفوع أو مُعاد، السبب",
  "res.read": "اقرأ القائمة",
  "res.bad": "تعذّر فهم {n} صفاً وتُرك.",
  "setup.title": "من يوقّع دورة الدفع",
  "setup.sub": "كشف الرواتب والدفعات الأخرى لكل منهما سلسلة. كل خطوة " +
    "بشخص مختلف. يغيّرها المدير العام وكل تغيير يُدقَّق.",
  "setup.run": "كشف الرواتب", "setup.other": "دفعات أخرى",
  "setup.saved": "تم الحفظ. الكشف الموقَّع يحتفظ بسلسلته.",
  "setup.locked": "وُقّع الكشف الحالي. لا تتغير سلسلته؛ تسري الجديدة على " +
    "الكشف التالي.",
  "setup.gm": "المدير العام وحده يغيّر هذا.",
  "approve.waitFinance": "بانتظار المالية: يراجع {name} الكشف قبل توقيع " +
    "المدير العام.",
  "approve.openCheck": "افتح مراجعة المالية",
  "na.title": "غير متاح",
  "na.body": "مراجعة المالية لمقعد المالية والموارد البشرية والمدير العام.",
};

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

/** Read when called, never at load: the tenant's words are filled in. */
export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, { ...wordVars(lang), ...v });

/** The module's words in the page's language. */
export function useFlowWords(): Say {
  return sayIn(useLocale().lang);
}
