// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
type Pair = readonly [en: string, ar: string];

export const WORDS_SCHED = {
  "sc.title": ["Scheduled imports", "الاستيرادات المجدولة"],
  "sc.lede": ["Say how often the Demo source should be loaded, and see " +
    "when a run is due. You press the button; the page then loads one " +
    "more week.", "حدّد مدى تكرار تحميل المصدر التجريبي، وانظر متى يحين " +
    "موعد التشغيل. تضغط أنت على الزر، ثم تحمّل الصفحة أسبوعًا إضافيًا."],
  "sc.noJob": ["The demo has no server job. Nothing runs by itself, not " +
    "in the background and not when this page opens. A schedule only " +
    "says when a run is due; you press Run now or Run all that are due.",
  "لا توجد في العرض التجريبي مهمة على خادم. لا يعمل شيء من تلقاء نفسه، " +
    "لا في الخلفية ولا عند فتح هذه الصفحة. الجدول يحدد فقط متى يحين " +
    "موعد التشغيل؛ تضغط أنت على «شغّل الآن» أو «شغّل كل المستحق»."],
  "sc.noNet": ["The Demo source holds fictional figures. No platform is " +
    "contacted and no key is used.", "المصدر التجريبي يحوي أرقامًا " +
    "وهمية. لا يُتصل بأي منصة ولا يُستخدم أي مفتاح."],
  "sc.table": ["Schedule for each kind of data",
    "الجدول لكل نوع من البيانات"],
  "sc.col.kind": ["Data", "البيانات"],
  "sc.col.source": ["Source", "المصدر"],
  "sc.col.cadence": ["How often", "التكرار"],
  "sc.col.last": ["Last run", "آخر تشغيل"],
  "sc.col.through": ["Loaded through", "محمّل حتى"],
  "sc.col.next": ["Next due", "الموعد التالي"],
  "sc.col.status": ["Status", "الحالة"],
  "sc.col.rows": ["Rows loaded", "الصفوف المحمّلة"],
  "sc.col.act": ["Run", "التشغيل"],
  "sc.cadence.off": ["Off", "متوقف"],
  "sc.cadence.daily": ["Daily", "يوميًا"],
  "sc.cadence.weekly": ["Weekly", "أسبوعيًا"],
  "sc.cadenceFor": ["How often for {kind}", "التكرار لـ {kind}"],
  "sc.never": ["Never", "أبدًا"],
  "sc.csv": ["A CSV import is in force", "استيراد CSV قيد الاستخدام"],
  "sc.nothing": ["Nothing loaded", "لا شيء محمّل"],
  "sc.st.due": ["Due", "مستحق"],
  "sc.st.ok": ["Up to date", "محدّث"],
  "sc.st.off": ["Schedule off", "الجدول متوقف"],
  "sc.run": ["Run now", "شغّل الآن"],
  "sc.runKind": ["Run now: {kind}", "شغّل الآن: {kind}"],
  "sc.runAll": ["Run all that are due", "شغّل كل المستحق"],
  "sc.nonDue": ["Nothing is due.", "لا شيء مستحق."],
  "sc.ran": ["Loaded the {kind} demo source through {date}: {n} rows.",
    "تم تحميل المصدر التجريبي لـ {kind} حتى {date}: {n} صفًا."],
  "sc.ranAll": ["{n} runs done.", "تم تنفيذ {n} عمليات تشغيل."],
  "sc.cadenceSet": ["The {kind} schedule is now {cadence}.",
    "جدول {kind} الآن {cadence}."],
  "sc.rowsN": ["{n} rows", "{n} صفًا"],
  "sc.why.SC_NO_CHANGE": ["The schedule already has that setting.",
    "الجدول مضبوط على هذا الخيار بالفعل."],
  "sc.why.SC_UP_TO_DATE": ["Already up to date", "محدّث بالفعل"],
  "sc.why.SC_BAD_THROUGH": ["The run does not follow the last one. Try " +
    "again.", "التشغيل لا يتبع آخر تشغيل. حاول مرة أخرى."],
  "sc.why.SC_CSV_IN_FORCE": ["A CSV import is in force for this data. " +
    "Clear it on the Import page first.", "يوجد استيراد CSV قيد " +
    "الاستخدام لهذه البيانات. امسحه من صفحة الاستيراد أولًا."],
  "sc.histH": ["Runs and changes", "عمليات التشغيل والتغييرات"],
  "sc.histNone": ["No schedule has been changed and nothing has been " +
    "run yet.", "لم يُغيَّر أي جدول ولم يُشغَّل شيء بعد."],
  "sc.hist.when": ["Date", "التاريخ"],
  "sc.hist.by": ["By", "بواسطة"],
  "sc.hist.what": ["What", "ماذا"],
  "sc.hist.detail": ["Detail", "التفاصيل"],
  "sc.ev.set-cadence": ["Schedule", "الجدول"],
  "sc.ev.run": ["Run", "تشغيل"],
  "sc.ev.detail.cadence": ["{kind}: {cadence}", "{kind}: {cadence}"],
  "sc.ev.detail.run": ["{kind}: through {through}, {n} rows",
    "{kind}: حتى {through}، {n} صفًا"],
  "sc.x.rows.title": ["Rows loaded, {kind}", "الصفوف المحمّلة، {kind}"],
  "sc.x.rows.summary": ["The rows the Demo source has delivered so far, " +
    "added up week by week.", "الصفوف التي سلّمها المصدر التجريبي حتى " +
    "الآن، مجموعة أسبوعًا بعد أسبوع."],
  "sc.x.rows.from": ["Demo source rows up to {date}",
    "صفوف المصدر التجريبي حتى {date}"],
  "sc.x.rows.rule": ["Each run loads the Demo source one more week. The " +
    "first run reaches 20 September 2026 and the last 25 October 2026.",
  "كل تشغيل يحمّل أسبوعًا إضافيًا من المصدر التجريبي. يصل التشغيل الأول " +
    "إلى 20 سبتمبر 2026 والأخير إلى 25 أكتوبر 2026."],
  "sc.x.rows.not": ["Rows the Demo source has not delivered yet.",
    "صفوف لم يسلّمها المصدر التجريبي بعد."],
  "sc.x.through.title": ["Loaded through, {kind}",
    "محمّل حتى، {kind}"],
  "sc.x.through.summary": ["The last day of the Demo source that is " +
    "loaded, read from the runs below.", "آخر يوم من المصدر التجريبي " +
    "محمّل، مأخوذ من عمليات التشغيل أدناه."],
  "sc.x.through.input": ["Runs so far", "عمليات التشغيل حتى الآن"],
  "sc.x.through.run": ["Run on {on}: through {through}",
    "تشغيل في {on}: حتى {through}"],
  "sc.x.through.whole": ["Loaded with Use demo data on the Import page: " +
    "the whole period", "حُمّل بخيار استخدام البيانات التجريبية في صفحة " +
    "الاستيراد: الفترة كلها"],
  "sc.x.from": ["Schedule and insights log", "الجدول وسجل الرؤى"],
} as const satisfies Record<string, Pair>;
