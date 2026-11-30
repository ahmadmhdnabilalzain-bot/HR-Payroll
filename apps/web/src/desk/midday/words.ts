import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the midday-break evidence page, English and Arabic.
 * An Arabic key exists for each English one with the same {placeholders}
 * (a unit test checks it). Nothing here claims compliance or that any
 * authority accepts anything: the page keeps evidence of what was
 * scheduled. Never the word "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "m.title": "Midday-break evidence",
  "m.lede": "On hot days, what was scheduled for outdoor-role staff " +
    "across your midday-break window, and what HR did about it.",
  "m.back": "Home",
  "m.state.open": "{n} to record",
  "m.state.done": "All days recorded",
  "m.state.none": "Below threshold throughout",
  "m.state.set": "Setting incomplete",
  "m.stat.days": "Days at or over the threshold",
  "m.stat.shifts": "Outdoor-role shifts across the window",
  "m.stat.logged": "Days with a step recorded",
  "m.why": "Why this figure",
  "m.setting": "Your midday-break setting",
  "m.setting.lede": "Set by your company. Saving is a step in the log, " +
    "so it can be undone and it is in the audit trail.",
  "m.tag.demo": "Demo setting: sample values, not your company's.",
  "m.tag.own": "Set by your company.",
  "m.from": "Window starts",
  "m.to": "Window ends",
  "m.start": "Break starts",
  "m.end": "Break ends",
  "m.heat": "Heat index at or above",
  "m.roles": "Roles counted as outdoor work",
  "m.save": "Save setting",
  "m.saved": "Setting saved.",
  "m.hint.title": "As we read it",
  "m.hint": "The ministry's midday-break page (mohre.gov.ae, read on " +
    "30 November 2026) lists 15 June to 15 September and 12:30 to " +
    "15:00 for work under the sun in open places, and names no heat " +
    "threshold. This is a hint beside your setting, not advice; your " +
    "PRO confirms the rule.",
  "m.p.dates": "Enter the window as two valid dates.",
  "m.p.order": "The window cannot end before it starts.",
  "m.p.long": "The window is too long to read at once (120 days).",
  "m.p.hours": "Enter the break as two times, the end after the start.",
  "m.p.heat": "Enter a whole heat index between 20 and 70.",
  "m.p.roles": "Choose at least one role counted as outdoor work.",
  "m.days": "Days at or over the threshold",
  "m.reading": "Heat index {heat}, threshold {limit}.",
  "m.shifts": "{n} outdoor-role shifts across {from} to {to}.",
  "m.noshifts": "Outdoor-role shifts across {from} to {to}: none.",
  "m.noroster": "The roster does not reach this day.",
  "m.hours": "{hours}",
  "m.step.break": "Break scheduled",
  "m.step.moved": "Shift moved",
  "m.step.none": "Outdoor work: none",
  "m.step.open": "To record",
  "m.do.break": "Break was scheduled",
  "m.do.moved": "A shift was moved",
  "m.do.none": "Outdoor work was none that day",
  "m.said.break": "Recorded: break scheduled.",
  "m.said.moved": "Recorded: shift moved.",
  "m.said.none": "Recorded: outdoor work none.",
  "m.empty.title": "No day is at or over your threshold",
  "m.empty.why": "In the window you set, none of the days the weather " +
    "feed read reached the heat index you entered.",
  "m.empty.bad": "The setting is incomplete",
  "m.basis": "Read from: your setting, the heat readings the weather " +
    "port gives (a day and a heat index, nothing about a person), and " +
    "the roster in this app. A shift counts when any part of it falls " +
    "inside the break window; leave and days off are left out. This " +
    "page keeps evidence of what was scheduled and what HR recorded. It " +
    "makes no claim that your company meets any rule.",
  "m.x.days.title": "Days at or over the threshold",
  "m.x.days.lede": "How the list was made.",
  "m.x.in1": "Window: {from} to {to} (your setting).",
  "m.x.in2": "Threshold: heat index {limit} (your setting).",
  "m.x.in3": "Readings the weather port gave for the window: {n}.",
  "m.x.rule": "Rule: a day is listed when its heat index is at or " +
    "above the threshold.",
  "m.x.day": "{day}: heat index {heat} is at or above {limit}.",
  "m.x.total": "Days at or over: {n}.",
  "m.x.shifts.title": "Outdoor-role shifts across the window",
  "m.x.shifts.lede": "How the count was made.",
  "m.x.sin1": "Break window: {start} to {end} (your setting).",
  "m.x.sin2": "Roles counted as outdoor work: {roles} (your setting).",
  "m.x.srule": "Rule: a roster shift counts when any part of it falls " +
    "inside the break window, on a listed day, for a person in those " +
    "roles who is not on leave.",
  "m.x.sday": "{day}: {n} shifts.",
  "m.x.stotal": "Shifts across the window: {n}.",
  "m.x.logged.title": "Days with a step recorded",
  "m.x.logged.lede": "Steps HR recorded, one per day.",
  "m.x.lday": "{day}: {step}.",
  "m.x.lnone": "Step recorded: none yet.",
  "m.x.ltotal": "Days with a step: {n} of {all}.",
  "m.x.basis": "Basis: your own settings, the weather port's readings " +
    "and this app's roster. Not a legal reading.",
  "m.item.what": "A day at or over your threshold, with the outdoor-role " +
    "shifts scheduled across the break window.",
  "m.na": "Midday-break evidence names the people who were scheduled, " +
    "so it is open to HR and the General manager only.",
};

export const AR: Record<string, string> = {
  "m.title": "أدلة استراحة منتصف النهار",
  "m.lede": "في الأيام الحارة: ما جُدول لموظفي الأعمال الخارجية خلال " +
    "نافذة استراحة منتصف النهار لدى شركتكم، وما سجّلته الموارد البشرية.",
  "m.back": "الرئيسية",
  "m.state.open": "{n} بانتظار التسجيل",
  "m.state.done": "سُجّلت كل الأيام",
  "m.state.none": "لا أيام عند الحد أو فوقه",
  "m.state.set": "الإعداد غير مكتمل",
  "m.stat.days": "أيام عند الحد أو فوقه",
  "m.stat.shifts": "ورديات الأدوار الخارجية خلال النافذة",
  "m.stat.logged": "أيام سُجّلت لها خطوة",
  "m.why": "لماذا هذا الرقم",
  "m.setting": "إعداد استراحة منتصف النهار لدى شركتكم",
  "m.setting.lede": "تحدده شركتكم. الحفظ خطوة في السجل، فيمكن التراجع " +
    "عنه ويظهر في سجل التدقيق.",
  "m.tag.demo": "إعداد تجريبي: قيم نموذجية وليست قيم شركتكم.",
  "m.tag.own": "تحدده شركتكم.",
  "m.from": "بداية النافذة",
  "m.to": "نهاية النافذة",
  "m.start": "بداية الاستراحة",
  "m.end": "نهاية الاستراحة",
  "m.heat": "مؤشر الحرارة عند هذا الحد أو فوقه",
  "m.roles": "الأدوار المعدودة عملاً خارجياً",
  "m.save": "حفظ الإعداد",
  "m.saved": "حُفظ الإعداد.",
  "m.hint.title": "كما نفهمه",
  "m.hint": "صفحة استراحة منتصف النهار لدى الوزارة (mohre.gov.ae، " +
    "قُرئت في 30 نوفمبر 2026) تذكر 15 يونيو إلى 15 سبتمبر ومن 12:30 " +
    "إلى 15:00 للعمل تحت الشمس في الأماكن المفتوحة، ولا تذكر حداً " +
    "لمؤشر الحرارة. هذه إشارة بجانب إعدادكم وليست نصيحة؛ ويؤكد مندوبكم " +
    "القاعدة.",
  "m.p.dates": "أدخلوا النافذة بتاريخين صحيحين.",
  "m.p.order": "لا يمكن أن تنتهي النافذة قبل أن تبدأ.",
  "m.p.long": "النافذة أطول من أن تُقرأ دفعة واحدة (120 يوماً).",
  "m.p.hours": "أدخلوا الاستراحة بوقتين، ونهايتها بعد بدايتها.",
  "m.p.heat": "أدخلوا مؤشر حرارة صحيحاً بين 20 و70.",
  "m.p.roles": "اختاروا دوراً واحداً على الأقل يُعدّ عملاً خارجياً.",
  "m.days": "أيام عند الحد أو فوقه",
  "m.reading": "مؤشر الحرارة {heat}، الحد {limit}.",
  "m.shifts": "{n} ورديات للأدوار الخارجية خلال {from} إلى {to}.",
  "m.noshifts": "لا ورديات للأدوار الخارجية خلال {from} إلى {to}.",
  "m.noroster": "الجدول لا يصل إلى هذا اليوم.",
  "m.hours": "{hours}",
  "m.step.break": "جُدولت استراحة",
  "m.step.moved": "نُقلت وردية",
  "m.step.none": "لا عمل خارجي",
  "m.step.open": "بانتظار التسجيل",
  "m.do.break": "جُدولت استراحة",
  "m.do.moved": "نُقلت وردية",
  "m.do.none": "لا عمل خارجي في هذا اليوم",
  "m.said.break": "سُجّل: جُدولت استراحة.",
  "m.said.moved": "سُجّل: نُقلت وردية.",
  "m.said.none": "سُجّل: لا عمل خارجي.",
  "m.empty.title": "لا يوجد يوم عند حدكم أو فوقه",
  "m.empty.why": "في النافذة التي حددتموها، لم يبلغ أي يوم قرأته " +
    "خدمة الطقس مؤشر الحرارة الذي أدخلتموه.",
  "m.empty.bad": "الإعداد غير مكتمل",
  "m.basis": "المصدر: إعدادكم، وقراءات الحرارة التي يقدمها منفذ الطقس " +
    "(يوم ومؤشر حرارة، ولا شيء عن أي شخص)، والجدول في هذا التطبيق. تُعدّ " +
    "الوردية إذا وقع أي جزء منها داخل نافذة الاستراحة؛ وتُستثنى الإجازات " +
    "وأيام الراحة. تحفظ هذه الصفحة أدلة ما جُدول وما سجّلته الموارد " +
    "البشرية، ولا تدّعي أن شركتكم تستوفي أي قاعدة.",
  "m.x.days.title": "أيام عند الحد أو فوقه",
  "m.x.days.lede": "كيف أُعدّت القائمة.",
  "m.x.in1": "النافذة: {from} إلى {to} (إعدادكم).",
  "m.x.in2": "الحد: مؤشر حرارة {limit} (إعدادكم).",
  "m.x.in3": "القراءات التي قدمها منفذ الطقس للنافذة: {n}.",
  "m.x.rule": "القاعدة: يُدرج اليوم إذا كان مؤشر حرارته عند الحد أو " +
    "فوقه.",
  "m.x.day": "{day}: مؤشر الحرارة {heat} عند {limit} أو فوقه.",
  "m.x.total": "أيام عند الحد أو فوقه: {n}.",
  "m.x.shifts.title": "ورديات الأدوار الخارجية خلال النافذة",
  "m.x.shifts.lede": "كيف حُسب العدد.",
  "m.x.sin1": "نافذة الاستراحة: {start} إلى {end} (إعدادكم).",
  "m.x.sin2": "الأدوار المعدودة عملاً خارجياً: {roles} (إعدادكم).",
  "m.x.srule": "القاعدة: تُعدّ وردية الجدول إذا وقع أي جزء منها داخل " +
    "نافذة الاستراحة، في يوم مدرج، لشخص في هذه الأدوار وليس في إجازة.",
  "m.x.sday": "{day}: {n} ورديات.",
  "m.x.stotal": "الورديات خلال النافذة: {n}.",
  "m.x.logged.title": "أيام سُجّلت لها خطوة",
  "m.x.logged.lede": "الخطوات التي سجّلتها الموارد البشرية، واحدة لكل يوم.",
  "m.x.lday": "{day}: {step}.",
  "m.x.lnone": "لم تُسجّل خطوة بعد.",
  "m.x.ltotal": "أيام لها خطوة: {n} من {all}.",
  "m.x.basis": "الأساس: إعداداتكم وقراءات منفذ الطقس وجدول هذا " +
    "التطبيق. وليس قراءة قانونية.",
  "m.item.what": "يوم عند حدكم أو فوقه، مع ورديات الأدوار الخارجية " +
    "المجدولة خلال نافذة الاستراحة.",
  "m.na": "أدلة استراحة منتصف النهار تذكر أسماء من جُدولوا، لذا هي " +
    "مفتوحة للموارد البشرية والمدير العام فقط.",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The page's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
