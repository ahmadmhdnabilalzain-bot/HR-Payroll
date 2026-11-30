import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the declared-travel page, English and Arabic. An Arabic
 * key exists for each English one with the same {placeholders} (a unit
 * test checks it). The page states no legal limit: the limit and the
 * alert steps are the company's own settings, and the PRO confirms the
 * rule. Nothing is filed and no authority is claimed to accept anything.
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "r.title": "Days outside the UAE",
  "r.lede.hr": "Trips people declared themselves, the days away for each, " +
    "and who is near your company's own limit.",
  "r.lede.me": "Your own declared trips, the days you have been away and " +
    "the days left before your company's limit.",
  "r.back": "Home",
  "r.state.alerts": "{n} to look at",
  "r.state.clear": "Clear for everyone",
  "r.state.me.over": "At or over the limit",
  "r.state.me.near": "Near the limit",
  "r.state.me.clear": "Clear",
  "r.state.set": "Setting incomplete",
  "r.s.alerts": "People to look at",
  "r.s.over": "People at or over the limit",
  "r.s.trips": "Trips declared",
  "r.s.away": "Days away in the last {look} days",
  "r.s.left": "Days left before the limit",
  "r.why": "Why this figure",
  "r.lv.over": "At or over your company's limit",
  "r.lv.near": "Within {n} days of the limit",
  "r.lv.clear": "Clear",
  "r.row.away": "Days away: {n}",
  "r.row.left": "Days left: {n}",
  "r.row.overby": "Over the limit by {n}",
  "r.row.ontrip": "On a trip now",
  "r.trip": "{from} to {to}: {n} days",
  "r.trip.open": "{from}, still away: {n} days so far",
  "r.trip.sample": "Sample trip",
  "r.declare": "Declare a trip",
  "r.declare.lede": "Only you declare your own trips. This page reads no " +
    "login place, no location and no device.",
  "r.from": "Leaving date",
  "r.to": "Return date",
  "r.still": "Still away",
  "r.declare.go": "Declare trip",
  "r.declared": "Trip declared.",
  "r.p.dates": "Enter the leaving date, and a return date unless you " +
    "are still away.",
  "r.p.order": "The return date must be after the leaving date.",
  "r.p.twice": "A trip leaving on that date is already declared.",
  "r.ret.date": "Return date",
  "r.ret.go": "Record return",
  "r.ret.said": "Return recorded.",
  "r.setting": "Your company's limit and alerts",
  "r.setting.lede": "Set by your company; your PRO confirms the rule. " +
    "This page states no legal limit. Saving is a step in the log, so it " +
    "can be undone and it is in the audit trail.",
  "r.tag.demo": "Demo setting: sample values, not your company's.",
  "r.tag.own": "Set by your company.",
  "r.limit": "Limit, days away",
  "r.steps": "Alert when this many days are left (comma apart)",
  "r.look": "Days looked back from today",
  "r.edges": "Count the leaving day and the return day both",
  "r.save": "Save setting",
  "r.saved": "Setting saved.",
  "r.pr.limit": "Enter a whole number of days for the limit.",
  "r.pr.steps": "Enter alert steps as whole days, each below the limit.",
  "r.pr.look": "Enter a look-back between 30 and 3650 days.",
  "r.list": "People and their trips",
  "r.empty.title": "Trips declared: none yet",
  "r.empty.why": "When a person declares a trip it appears here with " +
    "the days away.",
  "r.empty.bad": "The setting is incomplete",
  "r.basis": "Read from: trips people declared themselves on their own " +
    "seat, the return days they recorded, and your company's own " +
    "settings. A trip's leaving day counts as away; the return day " +
    "counts only if your setting says so; a trip still away counts to " +
    "today. Nothing is filed and no authority is claimed to accept " +
    "anything. A line to look at is a prompt for a conversation, not a " +
    "finding about anyone.",
  "r.x.away.title": "Days away",
  "r.x.away.lede": "How the days away were counted.",
  "r.x.in1": "Look-back: the last {look} days, to {today} (your setting).",
  "r.x.in2": "Counting: {rule}.",
  "r.x.edge1": "the leaving day counts, the return day does not",
  "r.x.edge2": "the leaving day and the return day both count",
  "r.x.trip": "Trip {from} to {to}: {n} days inside the look-back.",
  "r.x.tripopen": "Trip from {from}, still away to {today}: {n} days " +
    "inside the look-back.",
  "r.x.total": "Days away in total: {n}.",
  "r.x.left.title": "Days left",
  "r.x.left.lede": "How the days left were worked out.",
  "r.x.l1": "Your company's limit: {limit} days (your setting).",
  "r.x.l2": "Days away: {away}.",
  "r.x.l3": "Days left: {limit} less {away} is {left}.",
  "r.x.l4": "Alert steps: {steps} days left (your setting).",
  "r.x.l5": "Reached: {step}.",
  "r.x.l5none": "Reached: none.",
  "r.x.alerts.title": "People to look at",
  "r.x.alerts.lede": "Who is at an alert step or over.",
  "r.x.a1": "Rule: a person is listed when days left is at or below an " +
    "alert step, or the limit is reached.",
  "r.x.a2": "Alert steps: {steps} days left (your setting).",
  "r.x.aline": "{who}: {left} days left, {word}.",
  "r.x.atotal": "People listed: {n}.",
  "r.x.over.title": "People at or over the limit",
  "r.x.over.lede": "Who has no days left.",
  "r.x.trips.title": "Trips declared",
  "r.x.trips.lede": "How trips were counted.",
  "r.x.t1": "Trips people declared on their own seat: {n}.",
  "r.x.t2": "Sample trips of the demo: {n}.",
  "r.x.basis": "Basis: trips declared by the person, and your own " +
    "settings. Not a legal reading; your PRO confirms the rule.",
  "r.item.what": "A trip declared by the person, with the days away it " +
    "adds inside the look-back.",
  "r.na": "This page names people and their time away.",
};

export const AR: Record<string, string> = {
  "r.title": "أيام الإقامة خارج الدولة",
  "r.lede.hr": "الرحلات التي أعلنها الأشخاص بأنفسهم، وأيام الغياب لكل " +
    "منهم، ومن اقترب من حد شركتكم.",
  "r.lede.me": "رحلاتك التي أعلنتها، والأيام التي غبتها، والأيام " +
    "المتبقية قبل حد شركتكم.",
  "r.back": "الرئيسية",
  "r.state.alerts": "{n} للمراجعة",
  "r.state.clear": "الجميع ضمن الحد",
  "r.state.me.over": "عند الحد أو فوقه",
  "r.state.me.near": "قريب من الحد",
  "r.state.me.clear": "ضمن الحد",
  "r.state.set": "الإعداد غير مكتمل",
  "r.s.alerts": "أشخاص للمراجعة",
  "r.s.over": "أشخاص عند الحد أو فوقه",
  "r.s.trips": "رحلات معلنة",
  "r.s.away": "أيام الغياب في آخر {look} يوماً",
  "r.s.left": "الأيام المتبقية قبل الحد",
  "r.why": "لماذا هذا الرقم",
  "r.lv.over": "عند حد شركتكم أو فوقه",
  "r.lv.near": "ضمن {n} يوماً من الحد",
  "r.lv.clear": "ضمن الحد",
  "r.row.away": "أيام الغياب: {n}",
  "r.row.left": "الأيام المتبقية: {n}",
  "r.row.overby": "فوق الحد بمقدار {n}",
  "r.row.ontrip": "في رحلة الآن",
  "r.trip": "{from} إلى {to}: {n} يوماً",
  "r.trip.open": "{from}، لا يزال غائباً: {n} يوماً حتى الآن",
  "r.trip.sample": "رحلة نموذجية",
  "r.declare": "إعلان رحلة",
  "r.declare.lede": "أنت وحدك تعلن رحلاتك. لا تقرأ هذه الصفحة مكان " +
    "تسجيل الدخول ولا الموقع ولا الجهاز.",
  "r.from": "تاريخ المغادرة",
  "r.to": "تاريخ العودة",
  "r.still": "لا أزال غائباً",
  "r.declare.go": "إعلان الرحلة",
  "r.declared": "أُعلنت الرحلة.",
  "r.p.dates": "أدخل تاريخ المغادرة، وتاريخ العودة ما لم تكن لا تزال " +
    "غائباً.",
  "r.p.order": "يجب أن يكون تاريخ العودة بعد تاريخ المغادرة.",
  "r.p.twice": "رحلة تغادر في هذا التاريخ معلنة مسبقاً.",
  "r.ret.date": "تاريخ العودة",
  "r.ret.go": "تسجيل العودة",
  "r.ret.said": "سُجّلت العودة.",
  "r.setting": "حد شركتكم والتنبيهات",
  "r.setting.lede": "تحدده شركتكم؛ ويؤكد مندوبكم القاعدة. لا تذكر هذه " +
    "الصفحة حداً قانونياً. الحفظ خطوة في السجل، فيمكن التراجع عنه ويظهر " +
    "في سجل التدقيق.",
  "r.tag.demo": "إعداد تجريبي: قيم نموذجية وليست قيم شركتكم.",
  "r.tag.own": "تحدده شركتكم.",
  "r.limit": "الحد، بأيام الغياب",
  "r.steps": "تنبيه عند بقاء هذا العدد من الأيام (مفصولة بفاصلة)",
  "r.look": "أيام الرجوع إلى الوراء من اليوم",
  "r.edges": "احتساب يوم المغادرة ويوم العودة معاً",
  "r.save": "حفظ الإعداد",
  "r.saved": "حُفظ الإعداد.",
  "r.pr.limit": "أدخلوا عدداً صحيحاً من الأيام للحد.",
  "r.pr.steps": "أدخلوا خطوات التنبيه بأيام صحيحة، كل منها دون الحد.",
  "r.pr.look": "أدخلوا فترة رجوع بين 30 و3650 يوماً.",
  "r.list": "الأشخاص ورحلاتهم",
  "r.empty.title": "الرحلات المعلنة: لا شيء بعد",
  "r.empty.why": "عندما يعلن شخص رحلة تظهر هنا مع أيام الغياب.",
  "r.empty.bad": "الإعداد غير مكتمل",
  "r.basis": "المصدر: رحلات أعلنها الأشخاص بأنفسهم على مقاعدهم، وأيام " +
    "العودة التي سجّلوها، وإعدادات شركتكم. يُحتسب يوم المغادرة غياباً؛ " +
    "ولا يُحتسب يوم العودة إلا إذا نص إعدادكم؛ وتُحتسب الرحلة المستمرة " +
    "حتى اليوم. لا يُقدَّم شيء إلى أي جهة، ولا يُدّعى أن جهة تقبل أي " +
    "شيء. السطر الذي يستحق النظر دعوة إلى حديث، وليس حكماً على أحد.",
  "r.x.away.title": "أيام الغياب",
  "r.x.away.lede": "كيف حُسبت أيام الغياب.",
  "r.x.in1": "فترة الرجوع: آخر {look} يوماً حتى {today} (إعدادكم).",
  "r.x.in2": "طريقة العد: {rule}.",
  "r.x.edge1": "يُحتسب يوم المغادرة ولا يُحتسب يوم العودة",
  "r.x.edge2": "يُحتسب يوم المغادرة ويوم العودة معاً",
  "r.x.trip": "رحلة {from} إلى {to}: {n} يوماً ضمن فترة الرجوع.",
  "r.x.tripopen": "رحلة من {from}، لا يزال غائباً حتى {today}: {n} يوماً " +
    "ضمن فترة الرجوع.",
  "r.x.total": "مجموع أيام الغياب: {n}.",
  "r.x.left.title": "الأيام المتبقية",
  "r.x.left.lede": "كيف حُسبت الأيام المتبقية.",
  "r.x.l1": "حد شركتكم: {limit} يوماً (إعدادكم).",
  "r.x.l2": "أيام الغياب: {away}.",
  "r.x.l3": "الأيام المتبقية: {limit} ناقص {away} يساوي {left}.",
  "r.x.l4": "خطوات التنبيه: عند بقاء {steps} يوماً (إعدادكم).",
  "r.x.l5": "المبلوغ: {step}.",
  "r.x.l5none": "المبلوغ: لا شيء.",
  "r.x.alerts.title": "أشخاص للمراجعة",
  "r.x.alerts.lede": "من هو عند خطوة تنبيه أو فوق الحد.",
  "r.x.a1": "القاعدة: يُدرج الشخص إذا كانت أيامه المتبقية عند خطوة " +
    "تنبيه أو دونها، أو بلغ الحد.",
  "r.x.a2": "خطوات التنبيه: عند بقاء {steps} يوماً (إعدادكم).",
  "r.x.aline": "{who}: {left} يوماً متبقياً، {word}.",
  "r.x.atotal": "المدرجون: {n}.",
  "r.x.over.title": "أشخاص عند الحد أو فوقه",
  "r.x.over.lede": "من لم يبق له أي يوم.",
  "r.x.trips.title": "رحلات معلنة",
  "r.x.trips.lede": "كيف عُدّت الرحلات.",
  "r.x.t1": "رحلات أعلنها الأشخاص على مقاعدهم: {n}.",
  "r.x.t2": "رحلات نموذجية في العرض: {n}.",
  "r.x.basis": "الأساس: رحلات أعلنها الشخص نفسه وإعداداتكم. وليس قراءة " +
    "قانونية؛ ويؤكد مندوبكم القاعدة.",
  "r.item.what": "رحلة أعلنها الشخص، مع أيام الغياب التي تضيفها ضمن " +
    "فترة الرجوع.",
  "r.na": "تذكر هذه الصفحة أسماء الأشخاص ومدة غيابهم.",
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
