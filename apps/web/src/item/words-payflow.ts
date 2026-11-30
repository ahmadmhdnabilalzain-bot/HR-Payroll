/**
 * The words of the pay-run step pages and the Other payment page, in
 * English and Arabic, here and not in the shared catalogue. Same
 * {placeholders} in both. Decisions are "check", "sign off" and
 * "decline", never "approved". Nothing here claims a bank or an
 * authority accepted anything: it records what a named person did.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "label.run": "Pay run step",
  "label.other": "Other payment",
  "st.done": "Done", "st.waiting": "Waiting for {who}",
  "st.later": "Not yet: an earlier step comes first",
  "st.sentBack": "Sent back to HR",
  "since.run": "Run day", "since.done": "Done on", "since.made": "Made on",
  "who.hr": "HR", "who.finance": "Finance",
  "who.gm": "the General Manager",
  "who.nobody": "the Finance seat (no one holds it)",
  "s.prepared.title": "Pay run: prepared by HR",
  "s.prepared.what": "HR prepares the month's pay run and sends it on.",
  "s.prepared.why": "Nothing is checked or signed off until the run is " +
    "prepared.",
  "s.prepared.how1": "Fix every problem before sign-off.",
  "s.prepared.how2": "Open the run and read the figures.",
  "s.prepared.how3": "Send it on for the next step.",
  "s.finance.title": "Pay run: checked by Finance",
  "s.finance.what": "Finance checks the run before the General Manager " +
    "signs it off. It can send the run back to HR with a reason.",
  "s.finance.why": "A second pair of eyes before the final sign-off: " +
    "the General Manager signs only after this step.",
  "s.finance.how1": "Open the check page.",
  "s.finance.how2": "Check the run, or send it back to HR with a reason.",
  "s.finance.how3": "A check can be taken back until the next step acts.",
  "s.final.title": "Pay run: signed off by the General Manager",
  "s.final.what": "The General Manager signs the run off after every " +
    "earlier step is done.",
  "s.final.why": "Pay is held until the run is signed off; the {file} " +
    "is made only after that.",
  "s.final.how1": "Read the figures and the problems on the sign-off step.",
  "s.final.how2": "Sign off, or send it back with a reason.",
  "s.final.how3": "The sign-off can be taken back until the file exists.",
  "s.file.title": "Pay run: the {file} issued",
  "s.file.what": "HR issues the {file} once, after the sign-off.",
  "s.file.why": "After the file is issued nothing about the run is taken " +
    "back: a change is a rectification, an Other payment.",
  "s.file.how1": "Open the pay step.",
  "s.file.how2": "Issue the file once; a second issue is refused.",
  "s.file.how3": "Then record where it went.",
  "s.sent.title": "Pay run: the {file} sent",
  "s.sent.what": "HR records where the {file} went and the reference " +
    "that was given.",
  "s.sent.why": "The result of the file cannot be recorded until it has " +
    "been sent.",
  "s.sent.how1": "Open the pay step.",
  "s.sent.how2": "Choose where it went and type the reference.",
  "s.sent.how3": "Then record the result, line by line.",
  "s.result.title": "Pay run: the result recorded",
  "s.result.what": "HR records which lines were paid and which came back.",
  "s.result.why": "A line that came back is not paid until it is " +
    "corrected by a rectification, an Other payment.",
  "s.result.how1": "Open the pay step.",
  "s.result.how2": "Mark the lines that came back, with the reason.",
  "s.result.how3": "Each returned line then needs a rectification.",
  "s.close.title": "Pay run: closed",
  "s.close.what": "Finance or the General Manager closes the run once it " +
    "is paid, reconciled and nothing is left open.",
  "s.close.why": "A closed run is finished: the month's file has one " +
    "life, from issue to close.",
  "s.close.how1": "Open the pay step.",
  "s.close.how2": "Check that the bank statement is reconciled.",
  "s.close.how3": "Close the run; it is not closed by the person who " +
    "issued the file.",
  "rec.check": "Open the Finance check",
  "rec.approve": "Open the sign-off step",
  "rec.pay": "Open the pay step",
  "rec.other": "Open the payment",
  "f.step": "{what}, by {name}",
  "f.sentBack": "Sent back by {name}: {why}",
  "o.title": "{id}: {type}, {not}",
  "o.what": "{type} for {who}: {note}",
  "o.whatHidden": "{type}: {note}",
  "o.why": "It is paid outside the month's payroll, with its own " +
    "sign-off, payment record and entries in the books. It never " +
    "changes the month's payroll or its totals.",
  "o.how.draft1": "HR checks the draft.",
  "o.how.draft2": "HR sends it for sign-off, or edits it first.",
  "o.how.waiting1": "{who} takes the next step.",
  "o.how.waiting2": "Check or sign off, or decline with a reason.",
  "o.how.signed1": "HR or Finance makes the payment outside this product.",
  "o.how.signed2": "Record it as paid with the reference given.",
  "o.how.paid1": "Nothing is left to do. The payment record is on the " +
    "page.",
  "o.how.declined1": "Read the reason on the payment's page.",
  "o.how.declined2": "HR can start a new Other payment if it is still " +
    "needed.",
  "o.f.made": "Started by {name}",
  "o.f.step": "Step taken by {name}",
  "o.f.declined": "Declined by {name}: {why}",
  "o.f.paid": "Recorded as paid by {name}",
} as const;

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "label.run": "خطوة من كشف الرواتب",
  "label.other": "دفعة أخرى",
  "st.done": "تمت", "st.waiting": "بانتظار {who}",
  "st.later": "ليس بعد: تسبقها خطوة أخرى",
  "st.sentBack": "أُعيدت إلى الموارد البشرية",
  "since.run": "يوم الكشف", "since.done": "تمت في",
  "since.made": "أُنشئت في",
  "who.hr": "الموارد البشرية", "who.finance": "المالية",
  "who.gm": "المدير العام",
  "who.nobody": "مقعد المالية (لا يشغله أحد)",
  "s.prepared.title": "كشف الرواتب: أعدّته الموارد البشرية",
  "s.prepared.what": "تُعدّ الموارد البشرية كشف الشهر وتمرّره.",
  "s.prepared.why": "لا مراجعة ولا توقيع قبل أن يُعَدّ الكشف.",
  "s.prepared.how1": "عالج كل مشكلة قبل التوقيع.",
  "s.prepared.how2": "افتح الكشف واقرأ الأرقام.",
  "s.prepared.how3": "مرّره إلى الخطوة التالية.",
  "s.finance.title": "كشف الرواتب: راجعته المالية",
  "s.finance.what": "تراجع المالية الكشف قبل أن يوقّعه المدير العام. " +
    "ولها أن تعيده إلى الموارد البشرية مع السبب.",
  "s.finance.why": "عين ثانية قبل التوقيع الأخير: لا يوقّع المدير العام " +
    "إلا بعد هذه الخطوة.",
  "s.finance.how1": "افتح صفحة المراجعة.",
  "s.finance.how2": "راجع الكشف، أو أعده إلى الموارد البشرية مع السبب.",
  "s.finance.how3": "يمكن التراجع عن المراجعة ما لم تتحرك الخطوة التالية.",
  "s.final.title": "كشف الرواتب: وقّعه المدير العام",
  "s.final.what": "يوقّع المدير العام الكشف بعد إتمام كل الخطوات " +
    "السابقة.",
  "s.final.why": "تبقى الرواتب محجوزة حتى توقيع الكشف؛ ولا يُنشأ " +
    "{file} إلا بعده.",
  "s.final.how1": "اقرأ الأرقام والمشكلات في خطوة التوقيع.",
  "s.final.how2": "وقّع، أو أعده مع السبب.",
  "s.final.how3": "يمكن التراجع عن التوقيع ما دام الملف غير موجود.",
  "s.file.title": "كشف الرواتب: صدر {file}",
  "s.file.what": "تُصدر الموارد البشرية {file} مرة واحدة بعد التوقيع.",
  "s.file.why": "بعد صدور الملف لا يُسترجع شيء من الكشف: التغيير " +
    "تصحيح، وهو دفعة أخرى.",
  "s.file.how1": "افتح خطوة الدفع.",
  "s.file.how2": "أصدر الملف مرة واحدة؛ الإصدار الثاني مرفوض.",
  "s.file.how3": "ثم سجّل وجهته.",
  "s.sent.title": "كشف الرواتب: أُرسل {file}",
  "s.sent.what": "تسجّل الموارد البشرية وجهة {file} والمرجع الذي " +
    "أُعطيته.",
  "s.sent.why": "لا تُسجَّل نتيجة الملف قبل إرساله.",
  "s.sent.how1": "افتح خطوة الدفع.",
  "s.sent.how2": "اختر الوجهة واكتب المرجع.",
  "s.sent.how3": "ثم سجّل النتيجة سطراً سطراً.",
  "s.result.title": "كشف الرواتب: سُجّلت النتيجة",
  "s.result.what": "تسجّل الموارد البشرية السطور المدفوعة والسطور " +
    "المُعادة.",
  "s.result.why": "السطر المُعاد لا يُدفع حتى يُصحَّح بتصحيح، وهو دفعة " +
    "أخرى.",
  "s.result.how1": "افتح خطوة الدفع.",
  "s.result.how2": "علّم السطور المُعادة مع السبب.",
  "s.result.how3": "يحتاج كل سطر مُعاد إلى تصحيح بعد ذلك.",
  "s.close.title": "كشف الرواتب: أُغلق",
  "s.close.what": "تغلق المالية أو المدير العام الكشف بعد دفعه ومطابقته " +
    "ولا شيء مفتوح.",
  "s.close.why": "الكشف المغلق منتهٍ: لملف الشهر حياة واحدة، من الإصدار " +
    "إلى الإغلاق.",
  "s.close.how1": "افتح خطوة الدفع.",
  "s.close.how2": "تأكد من مطابقة كشف حساب البنك.",
  "s.close.how3": "أغلق الكشف؛ لا يغلقه من أصدر الملف.",
  "rec.check": "افتح مراجعة المالية",
  "rec.approve": "افتح خطوة التوقيع",
  "rec.pay": "افتح خطوة الدفع",
  "rec.other": "افتح الدفعة",
  "f.step": "{what}، بواسطة {name}",
  "f.sentBack": "أعادها {name}: {why}",
  "o.title": "{id}: {type}، {not}",
  "o.what": "{type} لـ {who}: {note}",
  "o.whatHidden": "{type}: {note}",
  "o.why": "تُدفع خارج كشف الشهر، بتوقيعها وسجل دفعها وقيودها في " +
    "الدفاتر. ولا تغيّر كشف الشهر ولا مجاميعه.",
  "o.how.draft1": "تراجع الموارد البشرية المسودة.",
  "o.how.draft2": "ترسلها للتوقيع، أو تعدّلها أولاً.",
  "o.how.waiting1": "{who} تأخذ الخطوة التالية.",
  "o.how.waiting2": "راجع أو وقّع، أو ارفض مع السبب.",
  "o.how.signed1": "تُجري الموارد البشرية أو المالية الدفع خارج هذا " +
    "المنتج.",
  "o.how.signed2": "سجّلها مدفوعة مع المرجع الذي أُعطيته.",
  "o.how.paid1": "لا شيء بقي. سجل الدفع في الصفحة.",
  "o.how.declined1": "اقرأ السبب في صفحة الدفعة.",
  "o.how.declined2": "للموارد البشرية أن تبدأ دفعة أخرى جديدة إن بقيت " +
    "الحاجة.",
  "o.f.made": "بدأها {name}",
  "o.f.step": "أخذ {name} خطوة",
  "o.f.declined": "رفضها {name}: {why}",
  "o.f.paid": "سجّلها {name} مدفوعة",
};

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);
