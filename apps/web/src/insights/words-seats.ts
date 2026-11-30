// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
type Pair = readonly [en: string, ar: string];

/** Seat permissions (`se.`) and the privacy page (`pv.`). */
export const WORDS_SEATS = {
  "se.title": ["Seat permissions", "صلاحيات المقاعد"],
  "se.lede": ["Who may open website and social media insights, import " +
    "data, take reports and set alerts. The General manager decides.",
  "من يفتح رؤى الموقع ووسائل التواصل، ويستورد البيانات، ويأخذ " +
    "التقارير، ويضبط التنبيهات. يقرر المدير العام."],
  "se.say": ["Seats the General manager has not granted cannot open " +
    "Insights; the IT manager never sees pay or spend.",
  "المقاعد التي لم يمنحها المدير العام لا تفتح الرؤى؛ ومدير تقنية " +
    "المعلومات لا يرى الرواتب ولا الإنفاق أبدًا."],
  "se.readOnly": ["Only the General manager can change this table. You " +
    "can read it.", "المدير العام وحده يغيّر هذا الجدول. يمكنك قراءته."],
  "se.matrix.h": ["Who can open what", "من يفتح ماذا"],
  "se.col.seat": ["Seat", "المقعد"],
  "se.col.reset": ["Defaults", "الافتراضي"],
  "se.col.why": ["Why", "السبب"],
  "se.cap.website": ["Website", "الموقع"],
  "se.cap.social": ["Social media", "وسائل التواصل"],
  "se.cap.spend": ["Spend", "الإنفاق"],
  "se.cap.import": ["Import", "الاستيراد"],
  "se.cap.report": ["Reports", "التقارير"],
  "se.cap.alerts": ["Alerts", "التنبيهات"],
  "se.role.gm": ["General manager", "المدير العام"],
  "se.role.hr": ["HR", "الموارد البشرية"],
  "se.role.manager": ["Manager", "المدير"],
  "se.role.it": ["IT manager", "مدير تقنية المعلومات"],
  "se.role.employee": ["Employee", "الموظف"],
  "se.fix.gm": ["The General manager has every capability. This cannot " +
    "be changed.", "للمدير العام كل الصلاحيات. لا يمكن تغيير ذلك."],
  "se.fix.it": ["The IT manager never has any capability: IT sees no " +
    "pay and no spend.", "مدير تقنية المعلومات لا يملك أي صلاحية: لا " +
    "يرى الرواتب ولا الإنفاق."],
  "se.fix.employee": ["Employees never have any capability here.",
    "الموظفون لا يملكون أي صلاحية هنا."],
  "se.fixed": ["Fixed", "ثابت"],
  "se.cell": ["{seat}: {cap}", "{seat}: {cap}"],
  "se.reset": ["Reset {seat} to defaults", "إعادة {seat} إلى الافتراضي"],
  "se.why.btn": ["Why can this seat open this?",
    "لماذا يستطيع هذا المقعد فتح هذا؟"],
  "se.depNote": ["Spend, Import, Reports and Alerts can only be granted " +
    "together with Website or Social media. Taking away both removes " +
    "them too.", "لا يُمنح الإنفاق والاستيراد والتقارير والتنبيهات إلا " +
    "مع الموقع أو وسائل التواصل. وسحبهما معًا يسحبها أيضًا."],
  "se.roNote": ["A read-only seat can read but never import or take " +
    "reports, whatever this table says.", "المقعد للقراءة فقط يقرأ ولا " +
    "يستورد ولا يأخذ تقارير، مهما قال هذا الجدول."],
  "se.reset.done": ["The {seat} seat is back to its defaults.",
    "عاد المقعد {seat} إلى الافتراضي."],
  "se.log.h": ["Changes", "التغييرات"],
  "se.log.none": ["Nobody has changed anything yet. Every seat has its " +
    "default.", "لم يغيّر أحد شيئًا بعد. لكل مقعد افتراضيه."],
  "se.log.when": ["When", "متى"],
  "se.log.by": ["By", "بواسطة"],
  "se.log.what": ["What", "ماذا"],
  "se.ev.allow": ["Allowed {cap} for the {seat} seat",
    "سُمح بـ{cap} للمقعد {seat}"],
  "se.ev.deny": ["Removed {cap} from the {seat} seat",
    "سُحب {cap} من المقعد {seat}"],
  "se.ev.reset": ["Reset the {seat} seat to its defaults",
    "أُعيد المقعد {seat} إلى الافتراضي"],
  "se.err.INS_SEAT_NOT_GM": ["Only the General manager can change seat " +
    "permissions.", "المدير العام وحده يغيّر صلاحيات المقاعد."],
  "se.err.INS_SEAT_BAD_SEAT": ["Only the HR and Manager seats can be " +
    "changed.", "يمكن تغيير مقعدي الموارد البشرية والمدير فقط."],
  "se.err.INS_SEAT_NEEDS_DATA": ["Grant Website or Social media first.",
    "امنح الموقع أو وسائل التواصل أولًا."],
  "se.err.INS_SEAT_SPEND_NEEDS_DATA": ["Spend can only be granted " +
    "together with Website or Social media.", "لا يُمنح الإنفاق إلا مع " +
    "الموقع أو وسائل التواصل."],
  "se.err.INS_SEAT_NO_CHANGE": ["That is already how it is: nothing to " +
    "change.", "هذا هو الوضع الحالي: لا شيء للتغيير."],
  "se.yes": ["Allowed", "مسموح"],
  "se.no": ["Not allowed", "غير مسموح"],
  "se.of": ["{n} of 6", "{n} من 6"],
  "se.from": ["The seat rules and the stored changes",
    "قواعد المقعد والتغييرات المخزنة"],
  "se.scope": ["Insights in this demo", "الرؤى في هذا العرض التجريبي"],
  "se.not.pay": ["Pay is not part of this: the IT manager never sees pay " +
    "or spend whatever the table says.", "الرواتب ليست جزءًا من هذا: " +
    "مدير تقنية المعلومات لا يرى الرواتب ولا الإنفاق مهما قال الجدول."],
  "se.rule.gm": ["The General manager has every capability and the HR " +
    "seat starts with every capability; the Manager seat starts with " +
    "none.", "للمدير العام كل الصلاحيات، ويبدأ مقعد الموارد البشرية بكل " +
    "الصلاحيات، ويبدأ مقعد المدير بلا أي صلاحية."],
  "se.rule.dep": ["Spend, Import, Reports and Alerts need Website or " +
    "Social media with them.", "الإنفاق والاستيراد والتقارير والتنبيهات " +
    "تحتاج الموقع أو وسائل التواصل معها."],
  "se.rule.readonly": ["A read-only seat can read but never import or " +
    "take reports.", "المقعد للقراءة فقط يقرأ ولا يستورد ولا يأخذ تقارير."],
  "se.why.title": ["What the {seat} seat can open",
    "ما يفتحه المقعد {seat}"],
  "se.why.summary": ["The {seat} seat has {n} of 6 capabilities: its " +
    "defaults, then the changes the General manager stored, in order.",
  "للمقعد {seat} عدد {n} من 6 صلاحيات: افتراضياته، ثم التغييرات التي " +
    "خزنها المدير العام بالترتيب."],
  "se.why.result": ["Capabilities", "الصلاحيات"],
  "se.step.gm": ["The General manager: every capability",
    "المدير العام: كل الصلاحيات"],
  "se.step.none": ["Never any capability", "لا صلاحية أبدًا"],
  "se.step.hr": ["HR defaults: every capability",
    "افتراضي الموارد البشرية: كل الصلاحيات"],
  "se.step.manager": ["Manager defaults: none", "افتراضي المدير: لا شيء"],
  "se.step.allow": ["Allowed {cap} on {on}", "سُمح بـ{cap} في {on}"],
  "se.step.deny": ["Removed {cap} on {on}", "سُحب {cap} في {on}"],
  "se.step.reset": ["Reset to defaults on {on}",
    "إعادة إلى الافتراضي في {on}"],
  "se.step.total": ["Capabilities now", "الصلاحيات الآن"],

  "pv.title": ["Privacy and data", "الخصوصية والبيانات"],
  "pv.lede": ["What Insights keeps, what it never keeps, where it lives " +
    "and how to remove it. Worked out from what is stored now.",
  "ما تحتفظ به الرؤى وما لا تحتفظ به أبدًا ومكانه وكيف يُزال. محسوب " +
    "مما هو مخزن الآن."],
  "pv.stored.h": ["What is stored", "ما المخزن"],
  "pv.col.kind": ["Data", "البيانات"],
  "pv.col.source": ["Source", "المصدر"],
  "pv.col.owner": ["Owner account", "الحساب المالك"],
  "pv.col.rows": ["Rows", "الأسطر"],
  "pv.col.period": ["Period", "الفترة"],
  "pv.kind.website": ["Website", "الموقع"],
  "pv.kind.social": ["Social media", "وسائل التواصل"],
  "pv.src.demo": ["Demo source", "المصدر التجريبي"],
  "pv.src.csv": ["CSV file: {label}", "ملف CSV: {label}"],
  "pv.nothing": ["Nothing imported", "لم يُستورد شيء"],
  "pv.logs.h": ["Saved items and change logs", "العناصر المحفوظة وسجلات " +
    "التغيير"],
  "pv.log.views": ["Saved views: {n} entries in the log",
    "العروض المحفوظة: {n} إدخالًا في السجل"],
  "pv.log.rules": ["Alert rules: {n} entries in the log",
    "قواعد التنبيه: {n} إدخالًا في السجل"],
  "pv.log.sched": ["Schedules: {n} entries in the log",
    "الجداول: {n} إدخالًا في السجل"],
  "pv.log.imports": ["Import log: {a} imports, {b} clears, {c} reports",
    "سجل الاستيراد: {a} استيرادًا، {b} مسحًا، {c} تقريرًا"],
  "pv.log.seats": ["Seat permission changes: {n}",
    "تغييرات صلاحيات المقاعد: {n}"],
  "pv.never.h": ["What is never stored or collected",
    "ما لا يُخزن ولا يُجمع أبدًا"],
  "pv.never.text": ["Names, emails, phone numbers, IP addresses, cookie " +
    "or device ids, handles, or any column about a private person. Only " +
    "totals are kept.", "الأسماء والبريد الإلكتروني وأرقام الهاتف " +
    "وعناوين IP ومعرّفات الكوكيز أو الأجهزة والمعرّفات الشخصية، أو أي " +
    "عمود عن شخص خاص. تُحفظ الإجماليات فقط."],
  "pv.never.cols": ["A file with any of these column names is refused:",
    "يُرفض أي ملف فيه أحد أسماء الأعمدة هذه:"],
  "pv.rule.h": ["The rule", "القاعدة"],
  "pv.rule": ["Company-owned accounts only; no scraping; no live " +
    "platform calls; no tracking code.", "حسابات مملوكة للشركة فقط؛ لا " +
    "كشط؛ لا اتصال مباشر بالمنصات؛ لا شيفرة تتبع."],
  "pv.where.h": ["Where it lives", "أين يوجد"],
  "pv.where": ["In this demo, in your browser; nothing leaves it.",
    "في هذا العرض التجريبي، داخل متصفحك؛ ولا يخرج منه شيء."],
  "pv.who.h": ["Who can read it", "من يستطيع قراءته"],
  "pv.who.line": ["{seat}: {caps}", "{seat}: {caps}"],
  "pv.who.none": ["nothing in Insights", "لا شيء في الرؤى"],
  "pv.who.all": ["everything in Insights", "كل شيء في الرؤى"],
  "pv.who.note": ["The IT manager never sees pay or spend.",
    "مدير تقنية المعلومات لا يرى الرواتب ولا الإنفاق أبدًا."],
  "pv.remove.h": ["How to remove it", "كيف تُزال"],
  "pv.clear.website": ["Clear website data", "مسح بيانات الموقع"],
  "pv.clear.social": ["Clear social media data",
    "مسح بيانات وسائل التواصل"],
  "pv.cleared": ["The {kind} data is cleared. The audit trail keeps the " +
    "fact of the clear, never the figures.", "تم مسح بيانات {kind}. " +
    "يحتفظ سجل التدقيق بواقعة المسح لا بالأرقام."],
  "pv.remove.note": ["Clearing removes the imported figures from this " +
    "browser. The audit trail keeps the fact that it was cleared, who " +
    "did it and when, but never the figures.", "المسح يزيل الأرقام " +
    "المستوردة من هذا المتصفح. يحتفظ سجل التدقيق بواقعة المسح ومن " +
    "فعله ومتى، لا بالأرقام."],
  "pv.remove.cant": ["Only a seat that may import can clear data.",
    "المقعد الذي يستطيع الاستيراد وحده يمسح البيانات."],
  "pv.remove.empty": ["Nothing to clear.", "لا شيء للمسح."],
  "pv.keep.h": ["How long", "المدة"],
  "pv.keep": ["Kept until cleared.", "تُحفظ حتى تُمسح."],
  "pv.kind.word.website": ["website", "الموقع"],
  "pv.kind.word.social": ["social media", "وسائل التواصل"],
} as const satisfies Record<string, Pair>;
