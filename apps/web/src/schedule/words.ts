// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import { wordVars } from "../tenant/tenant";

/**
 * The scheduled reports' words, English and Arabic together (the shared
 * catalogue is a shared list, so the module keeps its own pairs; a test
 * holds that each key has both, with the same placeholders).
 * "Queued to the in-app inbox" is the only delivery wording: nothing is
 * emailed and nothing leaves the browser.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  "list.title": ["Scheduled reports", "التقارير المجدولة"],
  "list.lede": ["Reports made on a rhythm and queued to the in-app inbox " +
    "of the people you name. Nothing is emailed: the demo keeps its own " +
    "clock, and a run only adds a line to the run log.",
  "تقارير تُعدّ بإيقاع منتظم وتُوضع في صندوق الوارد داخل التطبيق لمن " +
    "تسمّيهم. لا يُرسَل شيء بالبريد: للعرض ساعته الخاصة، والتشغيل يضيف " +
    "سطرًا إلى سجل التشغيل فقط."],
  "list.new": ["Schedule a report", "جدولة تقرير"],
  "list.log": ["Run log", "سجل التشغيل"],
  "list.none": ["The list fills when the first report is scheduled",
    "تمتلئ القائمة عند جدولة أول تقرير"],
  "list.noneWhy": ["A scheduled report is made on a rhythm and queued " +
    "to the in-app inbox of the people it names.",
    "يُعدّ التقرير المجدول بإيقاع محدد ويُوضع في صندوق الوارد داخل " +
      "التطبيق لمن يُسمَّون فيه."],
  "list.noneS1": ["Open a report you may see.",
    "افتح تقريرًا يحق لك الاطلاع عليه."],
  "list.noneS2": ["Choose Schedule this report and set its rhythm.",
    "اختر جدولة هذا التقرير وحدد إيقاعه."],
  "list.noneS3": ["It is listed here with its next run and its owner.",
    "يُدرج هنا مع تشغيله التالي وصاحبه."],
  "list.figure": ["Scheduled reports", "التقارير المجدولة"],
  "list.clock": ["Next runs count from {date} at 09:00, the demo's clock.",
    "تُحسب التشغيلات القادمة من {date} الساعة 09:00، ساعة العرض."],
  "col.name": ["Name", "الاسم"],
  "col.report": ["Report", "التقرير"],
  "col.freq": ["How often", "التكرار"],
  "col.next": ["Next run", "التشغيل القادم"],
  "col.recipients": ["Recipients", "المستلمون"],
  "col.format": ["File", "الملف"],
  "col.status": ["Status", "الحالة"],
  "col.owner": ["Owner", "المالك"],
  "col.runs": ["Runs", "التشغيلات"],
  "col.actions": ["Actions", "الإجراءات"],
  "col.at": ["When", "الوقت"],
  "col.schedule": ["Schedule", "الجدول"],
  "col.outcome": ["Outcome", "النتيجة"],
  "col.size": ["Rows and size", "الصفوف والحجم"],
  "col.delivery": ["Delivery", "التسليم"],
  "status.active": ["Active", "نشط"],
  "status.paused": ["Paused", "متوقف مؤقتًا"],
  "next.paused": ["Paused", "متوقف مؤقتًا"],
  "act.pause": ["Pause", "إيقاف مؤقت"],
  "act.resume": ["Resume", "استئناف"],
  "act.delete": ["Delete", "حذف"],
  "act.confirm": ["Delete for good", "حذف نهائي"],
  "act.keep": ["Keep it", "إبقاؤه"],
  "act.run": ["Run now (demo)", "تشغيل الآن (عرض)"],
  "act.running": ["Running…", "جارٍ التشغيل…"],
  "fq.daily": ["Every day at {time}", "كل يوم الساعة {time}"],
  "fq.weekly": ["Every {weekday} at {time}",
    "كل {weekday} الساعة {time}"],
  "fq.monthly": ["On day {day} of each month at {time}",
    "في اليوم {day} من كل شهر الساعة {time}"],
  "day.0": ["Sunday", "الأحد"], "day.1": ["Monday", "الاثنين"],
  "day.2": ["Tuesday", "الثلاثاء"], "day.3": ["Wednesday", "الأربعاء"],
  "day.4": ["Thursday", "الخميس"], "day.5": ["Friday", "الجمعة"],
  "day.6": ["Saturday", "السبت"],
  "runs.cell": ["{queued} queued, {failed} failed",
    "{queued} في الانتظار، {failed} فشل"],
  "view.of": ["Saved view: {name}", "عرض محفوظ: {name}"],
  "view.gone": ["A saved view that is no longer there",
    "عرض محفوظ لم يعد موجودًا"],
  "role.hr": ["HR", "الموارد البشرية"],
  "role.gm": ["General manager", "المدير العام"],
  "role.manager": ["Team manager", "مدير الفريق"],
  "role.employee": ["Employee seat", "مقعد الموظف"],
  "role.it": ["IT manager", "مدير تقنية المعلومات"],
  "who.role": ["{name} (role)", "{name} (دور)"],
  "f.title": ["Schedule this report", "جدولة هذا التقرير"],
  "f.lede": ["Pick when it runs and who gets it. It is queued to their " +
    "in-app inbox; there is no email and no outside address.",
  "اختر موعد التشغيل ومن يستلمه. يوضع في صندوق الوارد داخل التطبيق؛ لا " +
    "بريد ولا عنوان خارجي."],
  "f.name": ["Name", "الاسم"],
  "f.report": ["Report", "التقرير"],
  "f.pick": ["Pick a report", "اختر تقريرًا"],
  "f.reports": ["Reports", "التقارير"],
  "f.views": ["My saved views", "عروضي المحفوظة"],
  "f.freq": ["How often", "التكرار"],
  "f.weekday": ["On", "في يوم"],
  "f.day": ["Day of the month", "يوم الشهر"],
  "f.time": ["At (24-hour)", "الساعة (24 ساعة)"],
  "f.format": ["File", "الملف"],
  "f.people": ["People", "الأشخاص"],
  "f.roles": ["Roles", "الأدوار"],
  "f.recipients": ["Recipients", "المستلمون"],
  "f.team": ["Your team and you only.", "فريقك وأنت فقط."],
  "f.pay": ["This report has pay figures, so only people who may see " +
    "everyone's pay can be named.",
  "يحتوي هذا التقرير على أرقام الرواتب، فلا يُسمّى إلا من يحق له رؤية " +
    "رواتب الجميع."],
  "f.save": ["Save schedule", "حفظ الجدول"],
  "f.cancel": ["Cancel", "إلغاء"],
  "f.saved": ["Scheduled {name}", "تمت جدولة {name}"],
  "f.next": ["First run: {when}", "أول تشغيل: {when}"],
  "fmt.pdf": ["PDF", "PDF"],
  "fmt.csv": ["CSV", "CSV"],
  "why.role": ["Only HR, the General manager and managers can schedule " +
    "reports.", "الجدولة للموارد البشرية والمدير العام والمديرين فقط."],
  "why.name": ["Give the schedule a name.", "أعطِ الجدول اسمًا."],
  "why.report": ["Pick a report to schedule.", "اختر تقريرًا لجدولته."],
  "why.not-open": ["You can only schedule reports you can open.",
    "يمكنك جدولة التقارير التي تستطيع فتحها فقط."],
  "why.no-recipient": ["Pick at least one person or role.",
    "اختر شخصًا أو دورًا واحدًا على الأقل."],
  "why.outside-team": ["{who} is outside your team. A manager can name " +
    "themselves and their team only.",
  "{who} خارج فريقك. يسمّي المدير نفسه وفريقه فقط."],
  "why.pay-recipient": ["{who} cannot see pay, so this report cannot go " +
    "to them. Name someone from HR or the General manager, or pick a " +
    "report without pay.",
  "{who} لا يحق له رؤية الرواتب، فلا يمكن إرسال هذا التقرير إليه. سمِّ " +
    "من الموارد البشرية أو المدير العام، أو اختر تقريرًا بلا رواتب."],
  "why.time": ["Write the time as hours and minutes, like 08:30.",
    "اكتب الوقت بالساعات والدقائق، مثل 08:30."],
  "why.day": ["Pick a day from 1 to 28 (every month has them).",
    "اختر يومًا من 1 إلى 28 (موجودة في كل شهر)."],
  "why.format": ["Pick PDF or CSV.", "اختر PDF أو CSV."],
  "why.mine": ["Only the owner, HR or the General manager can change " +
    "this schedule.", "يغيّر هذا الجدول مالكه أو الموارد البشرية أو " +
    "المدير العام فقط."],
  "log.title": ["Run log", "سجل التشغيل"],
  "log.lede": ["Each run of a scheduled report: when, how it went, who " +
    "it was for and how big it was. Runs up to the demo's day are history; " +
    "Run now (demo) adds one.",
  "كل تشغيل لتقرير مجدول: متى، وكيف جرى، ولمن، وما حجمه. التشغيلات حتى " +
    "يوم العرض سجل تاريخي، وتشغيل الآن (عرض) يضيف واحدًا."],
  "log.figure": ["Runs in the log", "التشغيلات في السجل"],
  "log.none": ["The log fills when the first scheduled report runs",
    "يمتلئ السجل عند تشغيل أول تقرير مجدول"],
  "log.noneWhy": ["Each run of a scheduled report is kept here with " +
    "its outcome and who it was for.",
    "يُحفظ هنا كل تشغيل لتقرير مجدول مع نتيجته ولمن كان."],
  "log.noneS1": ["A report is scheduled.", "يُجدول تقرير."],
  "log.noneS2": ["It runs on its day, or with Run now.",
    "يُشغَّل في يومه أو بزر شغّل الآن."],
  "log.noneS3": ["The run is listed here, newest first.",
    "يُدرج التشغيل هنا، الأحدث أولًا."],
  "out.queued": ["Queued", "في الانتظار"],
  "out.failed": ["Failed", "فشل"],
  "delivery": ["Queued to the in-app inbox",
    "وُضع في صندوق الوارد داخل التطبيق"],
  "delivery.none": ["Nothing queued", "لم يوضع شيء"],
  "size": ["{rows} rows, {size}", "{rows} صفوف، {size}"],
  "size.kb": ["{n} KB", "{n} ك.ب"],
  "size.b": ["{n} bytes", "{n} بايت"],
  "manual": ["Run now (demo)", "تشغيل الآن (عرض)"],
  "masked": ["Amounts masked in the file", "المبالغ مخفية في الملف"],
  "to.n": ["{n} people", "{n} أشخاص"],
  "detail.back": ["Scheduled reports", "التقارير المجدولة"],
  "detail.runs": ["Runs of this schedule", "تشغيلات هذا الجدول"],
  "detail.gone": ["That schedule is not here. It may have been deleted.",
    "هذا الجدول غير موجود. ربما حُذف."],
  "detail.created": ["Made on {date}", "أُنشئ في {date}"],
  "t.paused": ["Paused {name}", "أُوقف {name} مؤقتًا"],
  "t.resumed": ["Resumed {name}", "استؤنف {name}"],
  "t.deleted": ["Deleted {name}", "حُذف {name}"],
  "t.ran": ["{name} ran: {rows} rows. Queued to the in-app inbox.",
    "تم تشغيل {name}: {rows} صفوف. وُضع في صندوق الوارد داخل التطبيق."],
  "t.failed": ["{name} could not run: {reason}",
    "تعذّر تشغيل {name}: {reason}"],
  "link.schedule": ["Schedule this report", "جدولة هذا التقرير"],
  "link.view": ["Schedule", "جدولة"],
  "ex.title": ["Runs of {name}", "تشغيلات {name}"],
  "ex.all": ["Every scheduled report", "كل التقارير المجدولة"],
  "ex.summary": ["{n} runs are in the run log: {q} queued and {f} failed.",
    "{n} تشغيلات في سجل التشغيل: {q} في الانتظار و{f} فشل."],
  "ex.queued": ["Runs queued to the in-app inbox",
    "تشغيلات وُضعت في صندوق الوارد"],
  "ex.failed": ["Runs that failed", "تشغيلات فشلت"],
  "ex.total": ["Runs in the log", "التشغيلات في السجل"],
  "ex.rule": ["A run is counted once it is in the run log. History up " +
    "to the demo's day comes from each schedule's rhythm; Run now (demo) " +
    "adds a run on top.",
  "يُحسب التشغيل عند دخوله سجل التشغيل. التاريخ حتى يوم العرض يأتي من " +
    "إيقاع كل جدول، وتشغيل الآن (عرض) يضيف تشغيلًا فوقه."],
  "ex.input": ["How often", "التكرار"],
  "ex.from": ["Scheduled reports", "التقارير المجدولة"],
  "ex.nc": ["No email is sent. A queued run is a note in each " +
    "recipient's in-app inbox.",
  "لا يُرسَل بريد. التشغيل في الانتظار ملاحظة في صندوق وارد كل مستلم."],
  "ex.scope": ["The demo's run log", "سجل التشغيل في العرض"],
  "note.title": ["{name}: {report}", "{name}: {report}"],
  "note.body": ["A scheduled report ran: {rows} rows, as {kind}.",
    "جرى تشغيل تقرير مجدول: {rows} صفوف، بصيغة {kind}."],
  "loading": ["Working it out…", "جارٍ الحساب…"],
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
