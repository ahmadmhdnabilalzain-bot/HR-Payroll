// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The projects module's words, English and Arabic together, with the
 * same {placeholders} in both. No text says an amount: hours are not
 * money, and the module shows none.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  "p.title": ["Projects", "المشاريع"],
  "p.lede": ["Projects for clients and for our own teams: phases, tasks, " +
    "who is planned and for how many hours a week, and the hours logged " +
    "against the plan.",
  "مشاريع للعملاء ولفرقنا: المراحل والمهام ومن هو مخطَّط وبكم ساعة " +
    "في الأسبوع، والساعات المسجَّلة مقابل الخطة."],
  "p.back": ["All projects", "كل المشاريع"],
  "p.resources": ["Resource grid", "شبكة الموارد"],
  "p.new": ["New project", "مشروع جديد"],
  "p.open": ["Open {name}", "افتح {name}"],
  "p.none": ["No projects yet", "لا مشاريع بعد"],
  "p.noneWhy": ["Make a project to plan its phases, tasks and people.",
    "أنشئ مشروعًا لتخطيط مراحله ومهامه وأفراده."],
  "p.unknown": ["There is no project with that name.",
    "لا يوجد مشروع بهذا الاسم."],
  // The list.
  "p.tileRunning": ["Projects running", "مشاريع جارية"],
  "p.tileOverdue": ["Tasks overdue", "مهام متأخرة"],
  "p.tileOver": ["People over capacity this week",
    "أشخاص فوق طاقتهم هذا الأسبوع"],
  "p.colProject": ["Project", "المشروع"],
  "p.colStatus": ["Status", "الحالة"],
  "p.colProgress": ["Progress", "التقدم"],
  "p.colHours": ["Hours", "الساعات"],
  "p.colOverdue": ["Overdue", "المتأخر"],
  "p.internal": ["Internal, owner {owner}", "داخلي، المسؤول {owner}"],
  "p.clientLine": ["Client: {client}. Owner: {owner}.",
    "العميل: {client}. المسؤول: {owner}."],
  "p.internalLine": ["Internal project. Owner: {owner}.",
    "مشروع داخلي. المسؤول: {owner}."],
  "p.st.planning": ["Planning", "قيد التخطيط"],
  "p.st.active": ["Running", "جارٍ"],
  "p.st.on-hold": ["On hold", "متوقف مؤقتًا"],
  "p.st.done": ["Finished", "منتهٍ"],
  "p.progressOf": ["{done} of {total} tasks done ({pct}%)",
    "{done} من {total} مهام منجزة ({pct}%)"],
  "p.hoursOf": ["{used} of {planned} planned",
    "{used} من {planned} مخطَّطة"],
  "p.hoursUntracked": ["{planned} planned, no billing project",
    "{planned} مخطَّطة، بلا مشروع فوترة"],
  "p.hoursUnit": ["{h} h", "{h} س"],
  "p.overdueN": ["{n} overdue", "{n} متأخرة"],
  "p.overdueNone": ["None overdue", "لا متأخر"],
  "p.ps.within": ["On plan", "ضمن الخطة"],
  "p.ps.ahead": ["Ahead of plan", "أسرع من الخطة"],
  "p.ps.over": ["Over the plan", "فوق الخطة"],
  "p.ps.none": ["No plan", "بلا خطة"],
  "p.ps.untracked": ["Not tracked in billing", "غير متتبَّع في الفوترة"],
  // The status page.
  "p.tileProgress": ["Progress", "التقدم"],
  "p.tileHours": ["Hours used against plan", "الساعات المستخدمة مقابل الخطة"],
  "p.tileOverdueOne": ["Overdue tasks", "المهام المتأخرة"],
  "p.hold": ["Put on hold", "أوقف مؤقتًا"],
  "p.resume": ["Resume", "استأنف"],
  "p.finish": ["Mark finished", "علّم كمنتهٍ"],
  "p.sec.phases": ["Phases", "المراحل"],
  "p.sec.people": ["People and planned hours", "الأفراد والساعات المخطَّطة"],
  "p.sec.tasks": ["Tasks", "المهام"],
  "p.sec.billing": ["Hours in billing", "الساعات في الفوترة"],
  "p.range": ["{from} to {to}", "من {from} إلى {to}"],
  "p.phaseTasks": ["{done} of {total} tasks done",
    "{done} من {total} مهام منجزة"],
  "p.phaseNoTasks": ["No task falls due in this phase",
    "لا مهمة تستحق في هذه المرحلة"],
  "p.phaseState.past": ["Past", "انتهت"],
  "p.phaseState.current": ["Now", "الآن"],
  "p.phaseState.upcoming": ["Coming", "قادمة"],
  "p.phasesNone": ["No phases yet.", "لا مراحل بعد."],
  "p.perWeek": ["{h} h a week", "{h} س في الأسبوع"],
  "p.logged": ["{h} logged", "{h} مسجَّلة"],
  "p.peopleNone": ["No one is planned on this project yet.",
    "لا أحد مخطَّط على هذا المشروع بعد."],
  "p.unassign": ["Take off", "أزل"],
  "p.unassignFor": ["Take {name} off {project}",
    "أزل {name} من {project}"],
  "p.billingLink": ["Open the hours in billing",
    "افتح الساعات في الفوترة"],
  "p.billingNone": ["No billing project is linked, so no hours are logged " +
    "against this plan.", "لا مشروع فوترة مرتبط، فلا ساعات مسجَّلة " +
    "مقابل هذه الخطة."],
  "p.task.done": ["Done", "منجزة"],
  "p.task.overdue": ["Overdue", "متأخرة"],
  "p.task.open": ["Open", "مفتوحة"],
  "p.task.line": ["{who}, due {date}", "{who}، تستحق {date}"],
  "p.tasksNone": ["No tasks yet.", "لا مهام بعد."],
  "p.markDone": ["Mark done", "علّم كمنجزة"],
  "p.markDoneFor": ["Mark done: {title}", "علّم كمنجزة: {title}"],
  "p.reopen": ["Reopen", "أعد الفتح"],
  "p.reopenFor": ["Reopen: {title}", "أعد فتح: {title}"],
  // Forms.
  "p.f.name": ["Project name", "اسم المشروع"],
  "p.f.client": ["Client", "العميل"],
  "p.f.internal": ["Internal, no client", "داخلي، بلا عميل"],
  "p.f.owner": ["Owner", "المسؤول"],
  "p.f.start": ["Starts", "يبدأ"],
  "p.f.end": ["Ends", "ينتهي"],
  "p.f.billing": ["Billing project", "مشروع الفوترة"],
  "p.f.noBilling": ["None", "لا شيء"],
  "p.f.make": ["Make the project", "أنشئ المشروع"],
  "p.f.phaseName": ["Phase name", "اسم المرحلة"],
  "p.f.phaseAdd": ["Add phase", "أضف مرحلة"],
  "p.f.person": ["Person", "الشخص"],
  "p.f.hours": ["Hours a week", "ساعات في الأسبوع"],
  "p.f.from": ["From", "من"],
  "p.f.to": ["To", "إلى"],
  "p.f.assign": ["Plan this person", "خطِّط لهذا الشخص"],
  "p.f.taskTitle": ["Task", "المهمة"],
  "p.f.taskWho": ["Given to", "تُسلَّم إلى"],
  "p.f.taskDue": ["Due", "تستحق"],
  "p.f.taskAdd": ["Add task", "أضف مهمة"],
  "p.bad": ["Check the entries: a name, dates with the start not after " +
    "the end, and whole hours from 1 to 60.",
  "راجع الإدخالات: اسم، وتواريخ لا تبدأ بعد نهايتها، وساعات كاملة من " +
    "1 إلى 60."],
  "p.badAssign": ["That person is already planned on this project in " +
    "those dates.", "هذا الشخص مخطَّط أصلًا على هذا المشروع في هذه " +
    "التواريخ."],
  "p.said.made": ["Made {project}.", "تم إنشاء {project}."],
  "p.said.phase": ["Added the phase {phase} to {project}.",
    "تمت إضافة المرحلة {phase} إلى {project}."],
  "p.said.assign": ["{name} is planned on {project} for {h} h a week.",
    "{name} مخطَّط على {project} بواقع {h} س في الأسبوع."],
  "p.said.unassign": ["{name} is off {project}.",
    "{name} خارج {project}."],
  "p.said.task": ["Gave {name} the task {title}.",
    "تم تكليف {name} بالمهمة {title}."],
  "p.said.status": ["{project} is now {status}.",
    "{project} أصبح الآن {status}."],
  // The resource grid.
  "p.res.title": ["Resource grid", "شبكة الموارد"],
  "p.res.lede": ["Who is over or under capacity, week by week. Capacity " +
    "takes the shift hours and the leave that is signed off into account.",
  "من هو فوق طاقته أو دونها أسبوعًا بأسبوع. تأخذ الطاقة ساعات المناوبة " +
    "والإجازات الموقَّعة في الحسبان."],
  "p.res.person": ["Person", "الشخص"],
  "p.res.weekOf": ["Week of {date}", "أسبوع {date}"],
  "p.res.cell": ["{load} of {cap} h", "{load} من {cap} س"],
  "p.res.over": ["Over by {h} h", "فوق بـ {h} س"],
  "p.res.fit": ["Fits", "مناسب"],
  "p.res.under": ["{h} h free", "{h} س متاحة"],
  "p.res.away": ["Away", "غائب"],
  "p.res.none": ["No one is planned on a running project.",
    "لا أحد مخطَّط على مشروع جارٍ."],
  "p.res.legend": ["Over: planned hours are above capacity. Fits: at " +
    "least 80% of capacity is planned. Free: less than that.",
  "فوق: الساعات المخطَّطة أعلى من الطاقة. مناسب: مخطَّط 80% على الأقل " +
    "من الطاقة. متاح: أقل من ذلك."],
  "p.res.why": ["Why this figure: capacity is the shift hours the roster " +
    "gives each day (a standard 8-hour day where no roster covers the " +
    "date) less leave that is signed off. Leave still waiting for a " +
    "decision takes nothing off. Planned hours add up the weekly hours " +
    "of every running project. Press a figure for its working.",
  "لماذا هذا الرقم: الطاقة هي ساعات المناوبة التي يعطيها الجدول كل يوم " +
    "(يوم عمل قياسي من 8 ساعات حيث لا جدول) ناقص الإجازات الموقَّعة. " +
    "الإجازة التي تنتظر القرار لا تُخصم. الساعات المخطَّطة تجمع الساعات " +
    "الأسبوعية لكل مشروع جارٍ. اضغط الرقم لترى حسابه."],
  "p.res.tileOver": ["Over capacity", "فوق الطاقة"],
  "p.res.tileFit": ["Fit", "مناسبون"],
  "p.res.tileFree": ["With free hours", "لديهم ساعات متاحة"],
  "p.res.thisWeek": ["this week", "هذا الأسبوع"],
  "p.res.cellLabel": ["{name}, week of {date}: {load} of {cap} hours, " +
    "{fit}", "{name}، أسبوع {date}: {load} من {cap} ساعة، {fit}"],
  // The explain drawer.
  "x.scope": ["Projects: the plan, the roster and the hours logged in " +
    "billing", "المشاريع: الخطة وجدول المناوبات والساعات المسجَّلة في " +
    "الفوترة"],
  "x.working": ["Our own working, as we apply it",
    "حسابنا الخاص كما نطبقه"],
  "x.cap.title": ["Capacity and planned hours", "الطاقة والساعات المخطَّطة"],
  "x.cap.subject": ["{name}, week of {date}", "{name}، أسبوع {date}"],
  "x.cap.over": ["Planned {load} h against a capacity of {cap} h: over " +
    "by {diff} h.", "مخطَّط {load} س مقابل طاقة {cap} س: فوق بـ {diff} س."],
  "x.cap.fit": ["Planned {load} h against a capacity of {cap} h: it fits.",
    "مخطَّط {load} س مقابل طاقة {cap} س: مناسب."],
  "x.cap.under": ["Planned {load} h against a capacity of {cap} h: " +
    "{diff} h free.", "مخطَّط {load} س مقابل طاقة {cap} س: {diff} س متاحة."],
  "x.cap.away": ["No capacity this week and nothing planned.",
    "لا طاقة هذا الأسبوع ولا شيء مخطَّط."],
  "x.cap.result": ["Planned hours that week", "الساعات المخطَّطة في الأسبوع"],
  "x.cap.sched": ["Shift hours scheduled", "ساعات المناوبة المجدولة"],
  "x.cap.leave": ["Leave signed off", "الإجازة الموقَّعة"],
  "x.cap.capacity": ["Capacity", "الطاقة"],
  "x.cap.planned": ["Planned hours", "الساعات المخطَّطة"],
  "x.cap.fromRoster": ["Shifts roster; a standard 8-hour day where none",
    "جدول المناوبات؛ يوم قياسي من 8 ساعات حيث لا جدول"],
  "x.cap.fromLeave": ["Time off, leave signed off",
    "الإجازات الموقَّعة"],
  "x.cap.fromPlan": ["Project plans of this person",
    "خطط المشاريع لهذا الشخص"],
  "x.cap.rule": ["Capacity is the scheduled shift hours less the leave " +
    "signed off. Over means planned hours above capacity; fits means at " +
    "least 80% of capacity is planned.",
  "الطاقة هي ساعات المناوبة المجدولة ناقص الإجازات الموقَّعة. فوق يعني " +
    "ساعات مخطَّطة أعلى من الطاقة؛ ومناسب يعني 80% على الأقل من الطاقة."],
  "x.cap.waiting": ["Leave waiting for a decision ({n} working days) is " +
    "not taken off.", "الإجازة التي تنتظر القرار ({n} أيام عمل) لا تُخصم."],
  "x.cap.skipped": ["Projects on hold or finished are left out of the " +
    "planned hours.", "المشاريع المتوقفة أو المنتهية خارج الساعات المخطَّطة."],
  "x.prog.title": ["Project progress", "تقدم المشروع"],
  "x.prog.summary": ["Progress is the tasks done divided by the tasks " +
    "set for the project, in whole per cent.",
  "التقدم هو المهام المنجزة مقسومة على المهام الموضوعة للمشروع، بنسبة " +
    "مئوية كاملة."],
  "x.prog.result": ["Progress", "التقدم"],
  "x.prog.done": ["Tasks done", "المهام المنجزة"],
  "x.prog.total": ["Tasks set", "المهام الموضوعة"],
  "x.prog.from": ["The shared task list", "قائمة المهام المشتركة"],
  "x.prog.step": ["Tasks done over tasks set, times 100",
    "المنجزة على الموضوعة، في 100"],
  "x.prog.rule": ["A task counts as done when it is marked done in the " +
    "shared task list. Tasks are tied to the project by their link.",
  "تُعدّ المهمة منجزة عند تعليمها كذلك في قائمة المهام المشتركة. وترتبط " +
    "المهام بالمشروع عبر رابطها."],
  "x.prog.none": ["A project with no tasks shows 0%.",
    "المشروع بلا مهام يظهر 0%."],
  "x.hrs.title": ["Hours against plan", "الساعات مقابل الخطة"],
  "x.hrs.summary": ["Hours used are the hours logged to the linked " +
    "billing project up to today. The plan is each person's weekly hours " +
    "times the weeks of their span.",
  "الساعات المستخدمة هي الساعات المسجَّلة على مشروع الفوترة المرتبط حتى " +
    "اليوم. والخطة هي الساعات الأسبوعية لكل شخص في أسابيع مدته."],
  "x.hrs.result": ["Hours used", "الساعات المستخدمة"],
  "x.hrs.person": ["{name}: hours logged", "{name}: الساعات المسجَّلة"],
  "x.hrs.total": ["Hours used", "الساعات المستخدمة"],
  "x.hrs.planned": ["Hours planned in all", "الساعات المخطَّطة كلها"],
  "x.hrs.toDate": ["Hours planned up to today", "المخطَّط حتى اليوم"],
  "x.hrs.fromPlan": ["The plan of this project", "خطة هذا المشروع"],
  "x.hrs.rule": ["Every entry logged to the billing project counts, " +
    "billable or not: it is time spent. Over the plan means more used " +
    "than planned in all; ahead means more than planned so far.",
  "كل إدخال مسجَّل على مشروع الفوترة يُحسب، قابلًا للفوترة أو لا: " +
    "فهو وقت مصروف. فوق الخطة يعني أكثر من المخطَّط كله؛ وأسرع يعني أكثر " +
    "من المخطَّط حتى الآن."],
  "x.hrs.untracked": ["No billing project is linked, so no hours used " +
    "are counted.", "لا مشروع فوترة مرتبط، فلا تُحسب ساعات مستخدمة."],
  "x.plan.title": ["Hours planned", "الساعات المخطَّطة"],
  "x.plan.summary": ["Each person's weekly hours times the calendar " +
    "weeks of their span, added up.",
  "الساعات الأسبوعية لكل شخص في الأسابيع التقويمية لمدته، مجموعة."],
  "x.plan.line": ["{name}: {h} h a week for {weeks} weeks",
    "{name}: {h} س في الأسبوع لمدة {weeks} أسابيع"],
  "x.plan.total": ["Hours planned in all", "الساعات المخطَّطة كلها"],
  "x.od.title": ["Overdue tasks", "المهام المتأخرة"],
  "x.od.summary": ["A task is overdue when it is not done and its due " +
    "date is before today.",
  "المهمة متأخرة إذا لم تُنجز وكان تاريخ استحقاقها قبل اليوم."],
  "x.od.result": ["Overdue tasks", "المهام المتأخرة"],
  "x.od.total": ["Tasks overdue", "المهام المتأخرة"],
  "x.od.from": ["The shared task list", "قائمة المهام المشتركة"],
  "x.od.today": ["Today in the demo", "اليوم في العرض"],
  "x.od.rule": ["Tasks due today are not overdue yet.",
    "المهام التي تستحق اليوم ليست متأخرة بعد."],
  "x.plan.rule": ["A span counts every calendar week (Monday to Sunday) " +
    "it touches, part weeks included.",
  "تحسب المدة كل أسبوع تقويمي (من الاثنين إلى الأحد) تلامسه، بما فيه " +
    "الأسابيع الجزئية."],
  "x.roll.rule": ["Each line is counted as it stands on the demo's date.",
    "يُحسب كل بند كما هو في تاريخ العرض."],
  "x.roll.running": ["Projects running", "المشاريع الجارية"],
  "x.roll.runningSummary": ["Each project that is running or being " +
    "planned counts once.", "كل مشروع جارٍ أو قيد التخطيط يُحسب مرة."],
  "x.roll.overdueSummary": ["The overdue tasks of every project, added " +
    "up.", "المهام المتأخرة في كل مشروع، مجموعة."],
  "x.roll.weekSummary": ["Each person in this group on the week grid " +
    "counts once, for the week shown.",
  "كل شخص في هذه المجموعة على شبكة الأسبوع يُحسب مرة، للأسبوع المعروض."],
  "x.roll.all": ["All projects", "كل المشاريع"],
  "x.roll.week": ["Week of {date}", "أسبوع {date}"],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

/** One word in one language. */
export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type Say = (key: WordKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}
