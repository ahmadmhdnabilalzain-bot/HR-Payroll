import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the bulk settlement and resettlement screens, in
 * English and Arabic, here and not in the shared catalogue. Decisions
 * are "book", "sign off" and "decline", never "approved". A
 * resettlement run says "Not a payroll" on every screen and in its
 * file (24ba). Nothing here claims an amount is lawful or that an
 * institution accepted a payment: a payment record is what a named
 * person typed.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude and not
// native reviewed.
export const EN: Record<string, string> = {
  "not.payroll": "Not a payroll",
  "na.title": "Not available",
  "na.body": "Bulk settlements and resettlement runs are for HR and the " +
    "General Manager. Your seat does not open them.",
  "imp.title": "Bulk final settlements",
  "imp.honest": "Paste or choose a file of people leaving. Each row is " +
    "worked out by the same rules as one person's settlement: gratuity " +
    "and unused leave pay. Unpaid leave days come off the service " +
    "before the gratuity, as the rule pack says. Notice pay, the " +
    "route's own lines, deductions and other dues are not worked out " +
    "here; HR adds them on each person's settlement document. Booking " +
    "records the settlements as a batch. It pays nothing and it is not " +
    "a payroll.",
  "imp.cols": "Columns, in a header row: employee_id, last_day " +
    "(year-month-day), reason ({routes}), unpaid_leave_days (whole " +
    "days) and unused_leave_days (up to two decimals).",
  "imp.text": "The file, pasted",
  "imp.choose": "Or choose a CSV file",
  "imp.sample": "Fill a sample file",
  "imp.check": "Check the file",
  "imp.clear": "Clear",
  "imp.read": "{n} rows read: {ok} ready, {bad} with problems.",
  "imp.problems": "Problems to fix",
  "imp.row": "Row {line}, {column}: {what}",
  "imp.file": "The file: {what}",
  "imp.preview": "Preview",
  "imp.book": "Book {n} settlements as a batch",
  "imp.bookFix": "Fix every problem first: a batch is booked whole.",
  "imp.hrOnly": "Only HR books a batch. You can read the preview.",
  "imp.batches": "Batches booked",
  "imp.noBatches": "No batch has been booked yet.",
  "imp.batchLine": "{n} people, booked by {who} on {date}",
  "imp.toResettle": "Resettlement runs",
  "col.person": "Person", "col.lastDay": "Last day", "col.reason": "Route",
  "col.unpaid": "Unpaid leave days", "col.unused": "Unused leave days",
  "col.gratuity": "Gratuity", "col.leavePay": "Leave pay",
  "col.total": "Gratuity and leave pay", "col.due": "Settlement",
  "col.paid": "Paid so far", "col.balance": "Balance due",
  "col.amount": "Amount", "col.ref": "Reference", "col.pick": "Choose",
  "col.batchTotal": "Batch total",
  "route.resignation": "Resignation",
  "route.notice": "Ended by the company with notice",
  "route.duty-breach": "Dismissal for failing basic duties",
  "route.probation": "Ended in probation", "route.closure": "Closure",
  "route.insolvency": "Insolvency or economic reasons",
  "outcome.not-applicable": "No Labour Law gratuity for this worker type",
  "outcome.not-eligible": "Under the minimum service for a gratuity",
  "p.missing-column": "the column {value} is missing",
  "p.no-rows": "there are no rows under the header",
  "p.too-many-rows": "more than {value} rows; split the file",
  "p.bad-file": "a quoted cell is not closed",
  "p.need-employee": "no employee id",
  "p.unknown-employee": "no employee {value} on record",
  "p.duplicate": "{value} is in the file twice",
  "p.settled": "{value} already has a settlement",
  "p.bad-date": "{value} is not a real date (year-month-day)",
  "p.before-joining": "{value} is before the person joined",
  "p.bad-reason": "{value} is not one of the routes",
  "p.bad-unpaid": "{value} is not a whole number of days",
  "p.unpaid-over-service": "{value} days is longer than the service",
  "p.bad-unused": "{value} is not a number of days (two decimals)",
  "p.engine": "not computed ({value})",
  "batch.title": "Settlement batch {id}",
  "batch.booked": "Booked by {who} on {date}. Not a payment.",
  "batch.undone": "Taken back by {who} on {date}.",
  "batch.undo": "Take back this batch",
  "batch.cannotUndo": "Someone in this batch has a payment or a run on " +
    "record, so the batch stays.",
  "batch.notFound": "There is no batch with this id.",
  "batch.back": "Bulk final settlements",
  "rs.title": "Resettlement runs",
  "rs.honest": "For people who left without full pay. The balance due " +
    "is the settlement less what was recorded as paid. A resettlement " +
    "run pays those balances on its own: it is not a payroll, it never " +
    "changes the month's pay run or its totals, and the General " +
    "Manager signs it off. Nothing here moves money.",
  "rs.record": "Record a payment made at exit",
  "rs.recordSub": "What a leaver was actually paid when they left, with " +
    "the payment reference your bank gave.",
  "rs.who": "Leaver", "rs.pickWho": "Choose a leaver",
  "rs.amount": "Amount paid, AED", "rs.ref": "Reference",
  "rs.save": "Record the payment",
  "rs.payments": "Payments recorded at exit",
  "rs.noPayments": "No payment at exit has been recorded yet.",
  "rs.payLine": "{id}, recorded by {who} on {date}, reference {ref}",
  "rs.undoPay": "Take back",
  "rs.owed": "Left without full pay",
  "rs.noOwed": "Nobody has a balance due. A leaver appears here once a " +
    "payment at exit is recorded that is less than the settlement.",
  "rs.make": "Make a resettlement run of {n}",
  "rs.makeNone": "Choose at least one person.",
  "rs.runs": "Runs", "rs.noRuns": "No resettlement run has been made.",
  "rs.runLine": "{n} people, made by {who} on {date}",
  "rs.unpaid": "Nothing recorded as paid yet",
  "rs.unpaidSub": "These leavers have a settlement and no payment on " +
    "record. Record what was paid at exit first; a settlement not paid " +
    "at all is paid from its own page or batch.",
  "rs.hrOnly": "Only HR records payments and makes a run.",
  "why.amount": "Enter an amount above zero, with a point for fils.",
  "why.over": "That is more than the balance due.",
  "why.ref": "Enter the payment reference your bank gave.",
  "why.who": "Choose the leaver.",
  "run.title": "Resettlement run {id}",
  "run.made": "Made by {who} on {date} and sent to the General Manager.",
  "run.signed": "Signed off by {who} on {date}.",
  "run.declined": "Declined by {who} on {date}: {reason}",
  "run.paid": "Recorded as paid by {who} on {date}, reference {ref}.",
  "run.sign": "Sign off", "run.decline": "Decline",
  "run.declineTitle": "Decline this resettlement run",
  "run.declineNote": "One reason is kept for each item in this batch.",
  "run.undo": "Take back my step", "run.paidAct": "Record as paid",
  "run.ref": "The payment reference your bank gave",
  "run.notYours": "You made this run, so another person signs it off.",
  "run.file": "Resettlement file {id}, not a payroll",
  "run.notFound": "There is no run with this id.",
  "run.total": "Run total",
  "st.waiting": "Waiting for sign-off", "st.signed-off": "Signed off",
  "st.paid": "Paid", "st.declined": "Declined", "st.booked": "Booked",
  "st.undone": "Taken back",
  "toast.booked": "Booked as a batch. Nothing is paid.",
  "toast.unbooked": "Batch taken back.",
  "toast.payment": "Payment recorded.", "toast.payUndone": "Taken back.",
  "toast.run": "Run made and sent for sign-off. Not a payroll.",
  "toast.signed": "Signed off.", "toast.declined": "Declined.",
  "toast.paid": "Recorded as paid. Not a payroll.",
  "toast.undone": "Step taken back.",
  "ex.title": "Settlement from the imported file",
  "ex.summary": "Service from {from} to {to}, less {unpaid} unpaid leave " +
    "days, at a last basic of the employee record. Gratuity and unused " +
    "leave pay are worked out by the one-person settlement rules.",
  "ex.result": "Gratuity and leave pay",
  "ex.joined": "Joined", "ex.lastDay": "Last working day",
  "ex.basic": "Last basic salary, monthly",
  "ex.unpaid": "Unpaid leave days", "ex.unused": "Unused annual leave days",
  "ex.route": "Route", "ex.record": "Employee record",
  "ex.file": "Imported file, row {line}",
  "ex.service": "Service counted",
  "ex.serviceText": "{years} whole years and {days} days",
  "ex.gratuity": "End-of-service gratuity",
  "ex.leavePay": "Unused leave at the day's basic wage",
  "ex.total": "Gratuity and leave pay",
  "ex.nc.route": "The route's own lines (notice pay, the warning " +
    "allowance) are not worked out in a bulk file; HR issues each " +
    "person's settlement document.",
  "ex.nc.rest": "Deductions and other dues are not worked out here.",
  "ex.scope": "UAE mainland rules, as we read them",
  "bx.title": "Balance due",
  "bx.summary": "The settlement on record less every payment recorded " +
    "for this person.",
  "bx.due": "Settlement on record",
  "bx.dueFrom": "Settlement worked out ({from})",
  "bx.ownPage": "the person's own settlement page",
  "bx.paid": "Paid at exit, {id}",
  "bx.paidFrom": "Payment recorded by HR",
  "bx.rule": "A second payment is not a payroll: it is paid on its own, " +
    "with its own sign-off and file.",
  "bx.cite": "Owner ruling, LEDGER 24ba",
  "bx.nc": "Money paid over the settlement is not recovered here.",
};

export const AR: Record<string, string> = {
  "not.payroll": "ليست كشف رواتب",
  "na.title": "غير متاح",
  "na.body": "التسويات المجمّعة ودفعات إعادة التسوية للموارد البشرية " +
    "والمدير العام. مقعدك لا يفتحها.",
  "imp.title": "تسويات نهاية الخدمة المجمّعة",
  "imp.honest": "الصق ملفاً للمغادرين أو اختره. يُحسب كل صف بالقواعد " +
    "نفسها لتسوية الشخص الواحد: مكافأة نهاية الخدمة وبدل الإجازة غير " +
    "المستخدمة. تُطرح أيام الإجازة بدون راتب من مدة الخدمة قبل المكافأة " +
    "كما تنص حزمة القواعد. لا تُحسب هنا بدلات الإنذار ولا بنود طريقة " +
    "الإنهاء ولا الاستقطاعات ولا المستحقات الأخرى؛ تضيفها الموارد " +
    "البشرية في مستند تسوية كل شخص. الحجز يسجل التسويات كمجموعة واحدة. " +
    "لا يدفع شيئاً وليس كشف رواتب.",
  "imp.cols": "الأعمدة في صف العناوين: employee_id و last_day " +
    "(سنة-شهر-يوم) و reason ({routes}) و unpaid_leave_days (أيام " +
    "كاملة) و unused_leave_days (حتى منزلتين عشريتين).",
  "imp.text": "الملف ملصوقاً",
  "imp.choose": "أو اختر ملف CSV",
  "imp.sample": "املأ ملفاً نموذجياً",
  "imp.check": "افحص الملف",
  "imp.clear": "امسح",
  "imp.read": "قُرئ {n} صفاً: {ok} جاهزة و{bad} فيها مشكلات.",
  "imp.problems": "مشكلات يجب إصلاحها",
  "imp.row": "الصف {line}، {column}: {what}",
  "imp.file": "الملف: {what}",
  "imp.preview": "معاينة",
  "imp.book": "احجز {n} تسويات كمجموعة واحدة",
  "imp.bookFix": "أصلح كل المشكلات أولاً: تُحجز المجموعة كاملة.",
  "imp.hrOnly": "الموارد البشرية وحدها تحجز المجموعة. يمكنك قراءة المعاينة.",
  "imp.batches": "المجموعات المحجوزة",
  "imp.noBatches": "لم تُحجز أي مجموعة بعد.",
  "imp.batchLine": "{n} أشخاص، حجزها {who} في {date}",
  "imp.toResettle": "دفعات إعادة التسوية",
  "col.person": "الشخص", "col.lastDay": "آخر يوم",
  "col.reason": "طريقة الإنهاء",
  "col.unpaid": "أيام الإجازة بدون راتب",
  "col.unused": "أيام الإجازة غير المستخدمة",
  "col.gratuity": "المكافأة", "col.leavePay": "بدل الإجازة",
  "col.total": "المكافأة وبدل الإجازة", "col.due": "التسوية",
  "col.paid": "المدفوع حتى الآن", "col.balance": "الرصيد المستحق",
  "col.amount": "المبلغ", "col.ref": "المرجع", "col.pick": "اختر",
  "col.batchTotal": "إجمالي المجموعة",
  "route.resignation": "استقالة",
  "route.notice": "إنهاء من الشركة مع إنذار",
  "route.duty-breach": "فصل للإخلال بالواجبات الأساسية",
  "route.probation": "إنهاء خلال فترة التجربة",
  "route.closure": "إغلاق المنشأة",
  "route.insolvency": "إعسار أو أسباب اقتصادية",
  "outcome.not-applicable": "لا مكافأة وفق قانون العمل لهذه الفئة",
  "outcome.not-eligible": "أقل من الحد الأدنى للخدمة لاستحقاق المكافأة",
  "p.missing-column": "العمود {value} غير موجود",
  "p.no-rows": "لا توجد صفوف تحت العناوين",
  "p.too-many-rows": "أكثر من {value} صف؛ قسّم الملف",
  "p.bad-file": "خلية بين علامتي اقتباس لم تُغلق",
  "p.need-employee": "لا يوجد رقم موظف",
  "p.unknown-employee": "لا يوجد موظف {value} في السجلات",
  "p.duplicate": "{value} مذكور في الملف مرتين",
  "p.settled": "لدى {value} تسوية بالفعل",
  "p.bad-date": "{value} ليس تاريخاً صحيحاً (سنة-شهر-يوم)",
  "p.before-joining": "{value} قبل تاريخ انضمام الشخص",
  "p.bad-reason": "{value} ليست من طرق الإنهاء",
  "p.bad-unpaid": "{value} ليس عدداً كاملاً من الأيام",
  "p.unpaid-over-service": "{value} يوماً أطول من مدة الخدمة",
  "p.bad-unused": "{value} ليس عدد أيام (منزلتان عشريتان)",
  "p.engine": "لم يُحتسب ({value})",
  "batch.title": "مجموعة التسويات {id}",
  "batch.booked": "حجزها {who} في {date}. ليست دفعاً.",
  "batch.undone": "استرجعها {who} في {date}.",
  "batch.undo": "استرجع هذه المجموعة",
  "batch.cannotUndo": "لدى أحد أفراد هذه المجموعة دفعة مسجلة، " +
    "فتبقى المجموعة.",
  "batch.notFound": "لا توجد مجموعة بهذا الرقم.",
  "batch.back": "تسويات نهاية الخدمة المجمّعة",
  "rs.title": "دفعات إعادة التسوية",
  "rs.honest": "لمن غادر دون أن يُدفع له كامل المستحق. الرصيد المستحق " +
    "هو التسوية ناقص ما سُجّل مدفوعاً. دفعة إعادة التسوية تدفع هذه " +
    "الأرصدة وحدها: ليست كشف رواتب، ولا تغيّر كشف الشهر ولا إجمالياته، " +
    "ويوقّعها المدير العام. لا شيء هنا ينقل أموالاً.",
  "rs.record": "سجّل دفعة تمت عند المغادرة",
  "rs.recordSub": "ما دُفع فعلاً للمغادر عند مغادرته، مع المرجع الذي " +
    "أعطاه البنك.",
  "rs.who": "المغادر", "rs.pickWho": "اختر مغادراً",
  "rs.amount": "المبلغ المدفوع بالدرهم", "rs.ref": "المرجع",
  "rs.save": "سجّل الدفعة",
  "rs.payments": "الدفعات المسجلة عند المغادرة",
  "rs.noPayments": "لم تُسجّل أي دفعة عند المغادرة بعد.",
  "rs.payLine": "{id}، سجّلها {who} في {date}، المرجع {ref}",
  "rs.undoPay": "استرجع",
  "rs.owed": "غادروا دون كامل المستحق",
  "rs.noOwed": "لا أحد لديه رصيد مستحق. يظهر المغادر هنا عند تسجيل دفعة " +
    "عند المغادرة أقل من التسوية.",
  "rs.make": "أنشئ دفعة إعادة تسوية لـ {n}",
  "rs.makeNone": "اختر شخصاً واحداً على الأقل.",
  "rs.runs": "الدفعات", "rs.noRuns": "لم تُنشأ أي دفعة إعادة تسوية.",
  "rs.runLine": "{n} أشخاص، أنشأها {who} في {date}",
  "rs.unpaid": "لم يُسجّل أي دفع بعد",
  "rs.unpaidSub": "لدى هؤلاء المغادرين تسوية ولا توجد دفعة مسجلة. سجّل " +
    "أولاً ما دُفع عند المغادرة؛ التسوية التي لم يُدفع منها شيء تُدفع " +
    "من صفحتها أو من مجموعتها.",
  "rs.hrOnly": "الموارد البشرية وحدها تسجّل الدفعات وتنشئ الدفعة.",
  "why.amount": "اكتب مبلغاً أكبر من صفر، بنقطة للفلس.",
  "why.over": "هذا أكثر من الرصيد المستحق.",
  "why.ref": "اكتب المرجع الذي أعطاه البنك.",
  "why.who": "اختر المغادر.",
  "run.title": "دفعة إعادة التسوية {id}",
  "run.made": "أنشأها {who} في {date} وأُرسلت إلى المدير العام.",
  "run.signed": "وقّعها {who} في {date}.",
  "run.declined": "رفضها {who} في {date}: {reason}",
  "run.paid": "سجّلها مدفوعة {who} في {date}، المرجع {ref}.",
  "run.sign": "وقّع", "run.decline": "ارفض",
  "run.declineTitle": "ارفض تشغيل إعادة التسوية هذا",
  "run.declineNote": "يُحفظ سبب واحد لكل بند في هذه الدفعة.",
  "run.undo": "استرجع خطوتي", "run.paidAct": "سجّل كمدفوعة",
  "run.ref": "المرجع الذي أعطاه البنك",
  "run.notYours": "أنت أنشأت هذه الدفعة، فيوقّعها شخص آخر.",
  "run.file": "ملف إعادة التسوية {id}، ليس كشف رواتب",
  "run.notFound": "لا توجد دفعة بهذا الرقم.",
  "run.total": "إجمالي الدفعة",
  "st.waiting": "بانتظار التوقيع", "st.signed-off": "تم التوقيع",
  "st.paid": "مدفوعة", "st.declined": "مرفوضة", "st.booked": "محجوزة",
  "st.undone": "مسترجعة",
  "toast.booked": "حُجزت كمجموعة واحدة. لم يُدفع شيء.",
  "toast.unbooked": "استُرجعت المجموعة.",
  "toast.payment": "سُجّلت الدفعة.", "toast.payUndone": "استُرجعت.",
  "toast.run": "أُنشئت الدفعة وأُرسلت للتوقيع. ليست كشف رواتب.",
  "toast.signed": "تم التوقيع.", "toast.declined": "تم الرفض.",
  "toast.paid": "سُجّلت كمدفوعة. ليست كشف رواتب.",
  "toast.undone": "استُرجعت الخطوة.",
  "ex.title": "تسوية من الملف المستورد",
  "ex.summary": "الخدمة من {from} إلى {to}، ناقص {unpaid} يوم إجازة " +
    "بدون راتب، على آخر راتب أساسي في سجل الموظف. تُحسب المكافأة " +
    "وبدل الإجازة غير المستخدمة بقواعد تسوية الشخص الواحد.",
  "ex.result": "المكافأة وبدل الإجازة",
  "ex.joined": "تاريخ الانضمام", "ex.lastDay": "آخر يوم عمل",
  "ex.basic": "آخر راتب أساسي شهري",
  "ex.unpaid": "أيام الإجازة بدون راتب",
  "ex.unused": "أيام الإجازة السنوية غير المستخدمة",
  "ex.route": "طريقة الإنهاء", "ex.record": "سجل الموظف",
  "ex.file": "الملف المستورد، الصف {line}",
  "ex.service": "مدة الخدمة المحتسبة",
  "ex.serviceText": "{years} سنوات كاملة و{days} يوماً",
  "ex.gratuity": "مكافأة نهاية الخدمة",
  "ex.leavePay": "الإجازة غير المستخدمة بأجر اليوم الأساسي",
  "ex.total": "المكافأة وبدل الإجازة",
  "ex.nc.route": "لا تُحسب بنود طريقة الإنهاء (بدل الإنذار، بدل " +
    "التنبيه) في ملف مجمّع؛ تصدر الموارد البشرية مستند تسوية كل شخص.",
  "ex.nc.rest": "لا تُحسب هنا الاستقطاعات ولا المستحقات الأخرى.",
  "ex.scope": "قواعد البر الرئيسي في الإمارات، كما نقرؤها",
  "bx.title": "الرصيد المستحق",
  "bx.summary": "التسوية المسجلة ناقص كل دفعة سُجّلت لهذا الشخص.",
  "bx.due": "التسوية المسجلة",
  "bx.dueFrom": "التسوية المحسوبة ({from})",
  "bx.ownPage": "صفحة تسوية الشخص",
  "bx.paid": "دُفع عند المغادرة، {id}",
  "bx.paidFrom": "دفعة سجّلتها الموارد البشرية",
  "bx.rule": "الدفعة الثانية ليست كشف رواتب: تُدفع وحدها، بتوقيعها " +
    "وملفها.",
  "bx.cite": "قرار المالك، السجل 24ba",
  "bx.nc": "لا يُسترد هنا ما دُفع زيادة على التسوية.",
};

export type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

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
