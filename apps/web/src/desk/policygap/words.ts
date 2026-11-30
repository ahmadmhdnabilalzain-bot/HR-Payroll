import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the policy-against-practice screen, English and Arabic,
 * with the same {placeholders}. A difference is a prompt to look at the
 * records, never a finding, never a legal conclusion. Decisions are
 * "mark reviewed" and "book a task", never "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "page.title": "Policy against practice",
  "page.lede": "Where a written policy line and the company's own " +
    "records differ. Differences to review, not findings.",
  "state.review": "{n} to review",
  "state.nothing": "Up to date",
  "strip.read": "Comparisons read",
  "strip.diff": "With a difference",
  "strip.review": "To review",
  "strip.done": "Reviewed or booked",
  "row.policy": "Written policy",
  "row.where": "Set in",
  "row.practice": "In the records",
  "row.diff": "Difference",
  "row.diffValue": "{diff} of {n}",
  "row.none": "Not compared yet: no records to read",
  "state.toReview": "To review",
  "state.reviewed": "Reviewed",
  "state.task": "Task booked",
  "state.clear": "No difference",
  "state.empty": "Not compared yet",
  "btn.why": "Why this figure",
  "btn.whyAll": "Why these figures",
  "btn.records": "Open the records",
  "btn.reviewed": "Mark reviewed",
  "btn.task": "Book a task",
  "toast.reviewed": "Marked as reviewed.",
  "toast.task": "Task booked for HR.",
  "task.title": "Look at a policy difference: {what}",
  "task.note": "A written policy line and the company's records " +
    "differ. Look at the records, then change the policy or the practice.",
  "list.label": "Comparisons",
  "basis": "Read from: the company's own policy library lines, its " +
    "settings (leave advance, loans, who signs off what) and its own " +
    "records (contracts, the leaving list, the staff file, leave and " +
    "absence records). A difference is a prompt to look at the " +
    "records. It is not a finding about anyone, not a legal " +
    "conclusion, and nothing is scored or ranked. Policy values are " +
    "set by your company.",
  "nb.title": "Comparisons not made",
  "nb.overtime": "Overtime against a cap: no overtime cap is held in " +
    "a setting the app can read (the Overtime policy 3.1 says only " +
    "that overtime should stay occasional).",
  "nb.carry": "Leave carried over against the cap: the policy points " +
    "to a limit in Setup, but no carry-over limit is held as a " +
    "setting here.",
  "nb.hours": "Working hours against clock-in spread: no written " +
    "working-hours setting is held, so there is nothing to compare " +
    "the clock-in records with.",
  "explain.title": "Why this figure: {what}",
  "explain.lede": "The inputs, the rule and the arithmetic, line by line.",
  "explain.policy": "Policy value: {v}.",
  "explain.where": "Set in: {w}.",
  "explain.counted": "Records compared: {n}. Read but not compared " +
    "(a figure missing): {skipped}.",
  "explain.noRecords": "Not compared yet: no record to read, so no " +
    "difference.",
  "explain.total": "Differences: {diff} of {n} records compared.",
  "explain.basis": "As we read it: a prompt to review the records, " +
    "not a finding, not a legal conclusion.",
  "all.title": "Why these figures",
  "all.read": "Comparisons read: {n} (the list below).",
  "all.diff": "With a difference: {n} comparisons have at least one " +
    "record that differs.",
  "all.review": "To review: {n} of those have no review or task " +
    "logged for the current number of differences.",
  "all.done": "Reviewed or booked: {n} have a review or a task logged.",
  "all.sum": "{diff} with a difference = {review} to review + " +
    "{done} reviewed or booked.",
  "notice.name": "Notice served against the contract",
  "notice.policy": "Notice written in each contract: {min} to {max} days",
  "notice.policyNone": "Contract notice days not on file for the " +
    "notices read",
  "notice.where": "Each contract (employee file); Notice period policy 1.2",
  "notice.practice": "{n} notices compared; {diff} served fewer days " +
    "than written; {skipped} not compared (no contract days on file)",
  "notice.rule": "A notice is a difference when the days served are " +
    "fewer than the days written in the contract. Days served run from " +
    "the day notice was given to the last working day.",
  "notice.calc": "{ref}: contract {written} days, served {served} " +
    "days, difference {delta}",
  "probation-cap.name": "Probation length against the written limit",
  "probation-cap.policy": "Probation never longer than {months} months",
  "probation-cap.where": "Probation policy 1.1",
  "probation-cap.practice": "{n} probation periods read; {diff} " +
    "longer than {months} months",
  "probation-cap.rule": "A probation period is a difference when its " +
    "end falls after the start date plus {months} months.",
  "probation-cap.calc": "{ref}: {fromOn} to {toOn} is {days} days; " +
    "the limit is {capDays} days; difference {delta}",
  "probation-end.name": "Probation past its end date",
  "probation-end.policy": "The outcome is recorded at the end of " +
    "probation",
  "probation-end.where": "Probation policy 2.1 and 2.2",
  "probation-end.practice": "{n} people on probation; {diff} past the " +
    "end date and still on probation",
  "probation-end.rule": "A person is a difference when still on " +
    "probation after the end date on the file.",
  "probation-end.calc": "{ref}: ends {endOn}; today {todayOn}; " +
    "{days} days past",
  "leave-ahead.name": "Leave asked for ahead of time",
  "leave-ahead.policy": "Ask at least {ahead} days ahead for more " +
    "than {over} days",
  "leave-ahead.where": "Leave policy 3.1",
  "leave-ahead.practice": "{n} annual leave requests over {over} days " +
    "read; {diff} asked fewer than {ahead} days ahead",
  "leave-ahead.rule": "A request is a difference when the days from " +
    "asking to the first day of leave are fewer than {ahead}. Only " +
    "annual leave longer than {over} days is read. Asked-on dates are " +
    "sample detail: the app keeps none for earlier leave.",
  "leave-ahead.calc": "{ref}: asked {askedOn}, starts {startOn}, " +
    "{ahead} days ahead; written {need}; difference {delta}",
  "sick-proof.name": "Medical proof for sick leave",
  "sick-proof.policy": "Medical report within {limit} working days",
  "sick-proof.where": "Leave policy 3.2",
  "sick-proof.practice": "{n} sick leave records read; {diff} with " +
    "proof later than {limit} working days",
  "sick-proof.rule": "A record is a difference when the working days " +
    "from the first day to the day the proof was received (or to " +
    "today while it is awaited) are more than {limit}.",
  "sick-proof.calc": "{ref}: {startOn} to {toOn} is {wd} working " +
    "days; written {limit}; difference {delta}",
  "sick-proof.calcOpen": "{ref}: proof awaited; {startOn} to {toOn} " +
    "is {wd} working days; written {limit}; difference {delta}",
  "adv-notice.name": "Leave advance: notice before the vacation",
  "adv-notice.policy": "At least {need} days between the request and " +
    "the first day away",
  "adv-notice.where": "Setup, leave salary in advance",
  "adv-notice.practice": "{n} advance requests read; {diff} with " +
    "fewer days of notice than the setting now says",
  "adv-notice.rule": "A request is a difference when its days of " +
    "notice are fewer than the setting in force now. Withdrawn and " +
    "declined requests are not read.",
  "adv-notice.calc": "{ref}: {lead} days of notice; setting {need}; " +
    "difference {delta}",
  "adv-months.name": "Leave advance: months to recover it",
  "adv-months.policy": "Recovered over at most {max} months",
  "adv-months.where": "Setup, leave salary in advance",
  "adv-months.practice": "{n} advance requests read; {diff} over " +
    "{max} months",
  "adv-months.rule": "A request is a difference when its months are " +
    "more than the setting in force now. Withdrawn and declined " +
    "requests are not read.",
  "adv-months.calc": "{ref}: {months} months; setting {max}; " +
    "difference {delta}",
  "loan-months.name": "Loan: months to recover it",
  "loan-months.policy": "Recovered over at most {max} months",
  "loan-months.where": "Setup, loans",
  "loan-months.practice": "{n} loan requests read; {diff} over " +
    "{max} months",
  "loan-months.rule": "A request is a difference when its months are " +
    "more than the setting in force now. Withdrawn and declined " +
    "requests are not read.",
  "loan-months.calc": "{ref}: {months} months; setting {max}; " +
    "difference {delta}",
  "chain.name": "Who signs: the levels on each request",
  "chain.policy": "Leave advances sign off in {advLevels} levels and " +
    "loans in {loanLevels}",
  "chain.where": "Setup, who signs off what",
  "chain.practice": "{n} requests read; {diff} sent under a different " +
    "chain from the setting now",
  "chain.rule": "A request is a difference when the chain it was " +
    "sent under (fixed when it was sent) is not the chain set now. " +
    "Withdrawn and declined requests are not read.",
  "chain.calc": "{ref}: sent under {then} levels, {signed} signed; " +
    "setting now {now} levels",
};

export const AR: Record<string, string> = {
  "page.title": "السياسة مقابل الممارسة",
  "page.lede": "المواضع التي يختلف فيها بند مكتوب في السياسة عن سجلات " +
    "الشركة نفسها. فروق للمراجعة وليست نتائج.",
  "state.review": "{n} للمراجعة",
  "state.nothing": "كل شيء محدّث",
  "strip.read": "المقارنات المقروءة",
  "strip.diff": "فيها فرق",
  "strip.review": "للمراجعة",
  "strip.done": "تمت مراجعتها أو حُجزت لها مهمة",
  "row.policy": "السياسة المكتوبة",
  "row.where": "مكان التحديد",
  "row.practice": "في السجلات",
  "row.diff": "الفرق",
  "row.diffValue": "{diff} من {n}",
  "row.none": "لم تُقارَن بعد: لا سجلات للقراءة",
  "state.toReview": "للمراجعة",
  "state.reviewed": "تمت المراجعة",
  "state.task": "حُجزت مهمة",
  "state.clear": "لا فرق",
  "state.empty": "لم تُقارَن بعد",
  "btn.why": "لماذا هذا الرقم",
  "btn.whyAll": "لماذا هذه الأرقام",
  "btn.records": "افتح السجلات",
  "btn.reviewed": "سجّل المراجعة",
  "btn.task": "احجز مهمة",
  "toast.reviewed": "سُجّلت المراجعة.",
  "toast.task": "حُجزت مهمة للموارد البشرية.",
  "task.title": "راجع فرقاً في السياسة: {what}",
  "task.note": "بند مكتوب في السياسة يختلف عن سجلات الشركة. راجع " +
    "السجلات ثم عدّل السياسة أو الممارسة.",
  "list.label": "المقارنات",
  "basis": "المصدر: بنود مكتبة سياسات الشركة نفسها، وإعداداتها (سلفة " +
    "الإجازة والقروض ومن يوقّع على ماذا)، وسجلاتها (العقود وقائمة " +
    "المغادرين وملف الموظفين وسجلات الإجازات والغياب). الفرق دعوة " +
    "إلى مراجعة السجلات. وهو ليس حكماً على أحد ولا استنتاجاً " +
    "قانونياً، ولا تُحتسب درجات ولا ترتيب. قيم السياسة تحددها " +
    "شركتك.",
  "nb.title": "مقارنات لم تُجرَ",
  "nb.overtime": "العمل الإضافي مقابل سقف: لا يوجد سقف للعمل " +
    "الإضافي في إعداد يستطيع التطبيق قراءته (سياسة العمل الإضافي 3.1 " +
    "تقول فقط إنه ينبغي أن يبقى استثنائياً).",
  "nb.carry": "الإجازة المرحّلة مقابل السقف: تشير السياسة إلى حد في " +
    "الإعدادات، لكن لا يوجد حد للترحيل محفوظ كإعداد هنا.",
  "nb.hours": "ساعات العمل مقابل توزيع أوقات الحضور: لا يوجد إعداد " +
    "مكتوب لساعات العمل، فلا شيء تُقارَن به سجلات الحضور.",
  "explain.title": "لماذا هذا الرقم: {what}",
  "explain.lede": "المدخلات والقاعدة والحساب سطراً بسطر.",
  "explain.policy": "قيمة السياسة: {v}.",
  "explain.where": "مكان التحديد: {w}.",
  "explain.counted": "السجلات المقارَنة: {n}. المقروءة دون مقارنة " +
    "(رقم ناقص): {skipped}.",
  "explain.noRecords": "لم تُقارَن بعد: لا سجل للقراءة، فلا فرق.",
  "explain.total": "الفروق: {diff} من {n} سجلاً مقارَناً.",
  "explain.basis": "كما نقرأها: دعوة إلى مراجعة السجلات، وليست نتيجة " +
    "ولا استنتاجاً قانونياً.",
  "all.title": "لماذا هذه الأرقام",
  "all.read": "المقارنات المقروءة: {n} (القائمة أدناه).",
  "all.diff": "فيها فرق: {n} مقارنة فيها سجل واحد على الأقل مختلف.",
  "all.review": "للمراجعة: {n} منها بلا مراجعة أو مهمة مسجلة لعدد " +
    "الفروق الحالي.",
  "all.done": "تمت مراجعتها أو حُجزت لها مهمة: {n} لها مراجعة أو مهمة " +
    "مسجلة.",
  "all.sum": "{diff} فيها فرق = {review} للمراجعة + {done} تمت " +
    "مراجعتها أو حُجزت لها مهمة.",
  "notice.name": "مدة الإشعار المقضية مقابل العقد",
  "notice.policy": "الإشعار المكتوب في كل عقد: من {min} إلى {max} يوماً",
  "notice.policyNone": "لا أيام إشعار في العقود للإشعارات المقروءة",
  "notice.where": "كل عقد (ملف الموظف)؛ سياسة فترة الإشعار 1.2",
  "notice.practice": "{n} إشعارات مقارَنة؛ {diff} قُضيت فيها أيام أقل " +
    "من المكتوب؛ {skipped} دون مقارنة (لا أيام في العقد)",
  "notice.rule": "الإشعار فرق عندما تقل الأيام المقضية عن الأيام " +
    "المكتوبة في العقد. تُحسب الأيام من يوم تقديم الإشعار إلى آخر يوم " +
    "عمل.",
  "notice.calc": "{ref}: العقد {written} يوماً، المقضي {served} يوماً، " +
    "الفرق {delta}",
  "probation-cap.name": "مدة التجربة مقابل الحد المكتوب",
  "probation-cap.policy": "التجربة لا تزيد على {months} أشهر",
  "probation-cap.where": "سياسة فترة التجربة 1.1",
  "probation-cap.practice": "{n} فترات تجربة مقروءة؛ {diff} أطول من " +
    "{months} أشهر",
  "probation-cap.rule": "فترة التجربة فرق عندما ينتهي بعد تاريخ البدء " +
    "مضافاً إليه {months} أشهر.",
  "probation-cap.calc": "{ref}: من {fromOn} إلى {toOn} هي {days} يوماً؛ " +
    "الحد {capDays} يوماً؛ الفرق {delta}",
  "probation-end.name": "تجربة تجاوزت تاريخ انتهائها",
  "probation-end.policy": "تُسجَّل النتيجة عند انتهاء التجربة",
  "probation-end.where": "سياسة فترة التجربة 2.1 و2.2",
  "probation-end.practice": "{n} أشخاص في التجربة؛ {diff} تجاوزوا " +
    "تاريخ الانتهاء وما زالوا في التجربة",
  "probation-end.rule": "الشخص فرق عندما يبقى في التجربة بعد تاريخ " +
    "الانتهاء المسجل في ملفه.",
  "probation-end.calc": "{ref}: تنتهي {endOn}؛ اليوم {todayOn}؛ " +
    "تجاوزت بـ {days} يوماً",
  "leave-ahead.name": "طلب الإجازة قبل موعدها",
  "leave-ahead.policy": "اطلب قبل {ahead} أيام على الأقل لأكثر من " +
    "{over} أيام",
  "leave-ahead.where": "سياسة الإجازات 3.1",
  "leave-ahead.practice": "{n} طلبات إجازة سنوية تزيد على {over} أيام؛ " +
    "{diff} طُلبت قبل أقل من {ahead} أيام",
  "leave-ahead.rule": "الطلب فرق عندما تقل الأيام من الطلب إلى أول " +
    "يوم إجازة عن {ahead}. تُقرأ فقط الإجازة السنوية الأطول من {over} " +
    "أيام. تواريخ الطلب بيانات تجريبية: لا يحتفظ التطبيق بها للإجازات " +
    "السابقة.",
  "leave-ahead.calc": "{ref}: طُلبت {askedOn}، تبدأ {startOn}، قبل " +
    "{ahead} يوماً؛ المكتوب {need}؛ الفرق {delta}",
  "sick-proof.name": "التقرير الطبي للإجازة المرضية",
  "sick-proof.policy": "تقرير طبي خلال {limit} أيام عمل",
  "sick-proof.where": "سياسة الإجازات 3.2",
  "sick-proof.practice": "{n} سجلات إجازة مرضية؛ {diff} وصل إثباتها " +
    "بعد أكثر من {limit} أيام عمل",
  "sick-proof.rule": "السجل فرق عندما تزيد أيام العمل من أول يوم إلى " +
    "يوم استلام الإثبات (أو إلى اليوم ما دام منتظراً) على {limit}.",
  "sick-proof.calc": "{ref}: من {startOn} إلى {toOn} هي {wd} أيام " +
    "عمل؛ المكتوب {limit}؛ الفرق {delta}",
  "sick-proof.calcOpen": "{ref}: الإثبات منتظر؛ من {startOn} إلى " +
    "{toOn} هي {wd} أيام عمل؛ المكتوب {limit}؛ الفرق {delta}",
  "adv-notice.name": "سلفة الإجازة: المهلة قبل السفر",
  "adv-notice.policy": "{need} أيام على الأقل بين الطلب وأول يوم غياب",
  "adv-notice.where": "الإعدادات، سلفة الراتب قبل الإجازة",
  "adv-notice.practice": "{n} طلبات سلفة مقروءة؛ {diff} بمهلة أقل مما " +
    "يقوله الإعداد الآن",
  "adv-notice.rule": "الطلب فرق عندما تقل مهلته عن الإعداد الساري " +
    "الآن. الطلبات المسحوبة والمرفوضة لا تُقرأ.",
  "adv-notice.calc": "{ref}: مهلة {lead} يوماً؛ الإعداد {need}؛ " +
    "الفرق {delta}",
  "adv-months.name": "سلفة الإجازة: أشهر الاسترداد",
  "adv-months.policy": "تُسترد على {max} أشهر كحد أقصى",
  "adv-months.where": "الإعدادات، سلفة الراتب قبل الإجازة",
  "adv-months.practice": "{n} طلبات سلفة مقروءة؛ {diff} فوق {max} أشهر",
  "adv-months.rule": "الطلب فرق عندما تزيد أشهره على الإعداد الساري " +
    "الآن. الطلبات المسحوبة والمرفوضة لا تُقرأ.",
  "adv-months.calc": "{ref}: {months} أشهر؛ الإعداد {max}؛ الفرق {delta}",
  "loan-months.name": "القرض: أشهر الاسترداد",
  "loan-months.policy": "يُسترد على {max} أشهر كحد أقصى",
  "loan-months.where": "الإعدادات، القروض",
  "loan-months.practice": "{n} طلبات قرض مقروءة؛ {diff} فوق {max} أشهر",
  "loan-months.rule": "الطلب فرق عندما تزيد أشهره على الإعداد الساري " +
    "الآن. الطلبات المسحوبة والمرفوضة لا تُقرأ.",
  "loan-months.calc": "{ref}: {months} أشهر؛ الإعداد {max}؛ الفرق {delta}",
  "chain.name": "من يوقّع: مستويات كل طلب",
  "chain.policy": "سلف الإجازة تُوقَّع على {advLevels} مستويات " +
    "والقروض على {loanLevels}",
  "chain.where": "الإعدادات، من يوقّع على ماذا",
  "chain.practice": "{n} طلبات مقروءة؛ {diff} أُرسلت بسلسلة تختلف عن " +
    "الإعداد الآن",
  "chain.rule": "الطلب فرق عندما تختلف السلسلة التي أُرسل بها (ثابتة " +
    "عند الإرسال) عن السلسلة المحددة الآن. الطلبات المسحوبة والمرفوضة " +
    "لا تُقرأ.",
  "chain.calc": "{ref}: أُرسل على {then} مستويات، وُقّع {signed}؛ " +
    "الإعداد الآن {now} مستويات",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
