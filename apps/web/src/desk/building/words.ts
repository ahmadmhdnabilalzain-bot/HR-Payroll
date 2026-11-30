import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Every word of the building and energy screen, in English and Arabic.
 * A key is `bld.<name>`; every English key has an Arabic key with the
 * same {placeholders} (a unit test checks it). Decisions are "book" and
 * "leave", never "approved".
 */
// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
export const EN: Record<string, string> = {
  "bld.title": "Building and energy",
  "bld.lede": "How much each zone is used and what it costs in energy, " +
    "as counts and kWh. No one is identified.",
  "bld.stateLook": "{n} to look at",
  "bld.stateNone": "Nothing to look at",
  "bld.sourceHead": "Where the figures come from",
  "bld.reading": "Reading from: {label}.",
  "bld.s.zones": "Zones",
  "bld.s.days": "Days read",
  "bld.s.kwh": "Energy used (kWh)",
  "bld.s.proposals": "Zones to look at",
  "bld.s.setting": "Used-under setting",
  "bld.why": "Why this figure",
  "bld.whyFor": "Why this figure: {what}",
  "bld.tableLabel": "Zones, last four weeks",
  "bld.col.zone": "Zone",
  "bld.col.avg": "Average occupancy",
  "bld.col.peak": "Peak occupancy",
  "bld.col.kwh": "Energy (kWh)",
  "bld.col.per": "kWh per occupant-day",
  "bld.col.why": "Figures",
  "bld.fig.avg": "average occupancy",
  "bld.fig.peak": "peak occupancy",
  "bld.fig.kwh": "energy",
  "bld.fig.per": "kWh per occupant-day",
  "bld.propHead": "Proposals",
  "bld.propLabel": "Zones used under the setting",
  "bld.propose": "{zone} is used under {pct}% of its seats on {days}: " +
    "consider closing it that day.",
  "bld.look": "To look at",
  "bld.booked": "Review booked",
  "bld.left": "Left as it is",
  "bld.book": "Book the review",
  "bld.skip": "Leave as it is",
  "bld.said.book": "Review booked as a task.",
  "bld.said.skip": "Left as it is.",
  "bld.said.setting": "Setting saved.",
  "bld.setHead": "The level your company sets",
  "bld.setLabel": "Used under, percent of seats",
  "bld.setSave": "Save setting",
  "bld.setStart": "This is the starting value. Your company sets its own.",
  "bld.setSet": "Set by your company.",
  "bld.emptyTitle": "No zone is under the setting",
  "bld.emptyWhy": "Every weekday of every zone reaches the level your " +
    "company set. Raise the setting to see the quietest days.",
  "bld.basis": "Read from: per zone and day, an average and a peak " +
    "count of people and the energy used in kWh, nothing else. No " +
    "name, badge, door, Wi-Fi or location record is read, and there is " +
    "no lone-worker or door-alert feature. A weekday is judged only " +
    "with {min} or more days of data. A proposal is a question about " +
    "space; nothing is closed here.",
  "bld.wd.1": "Mondays",
  "bld.wd.2": "Tuesdays",
  "bld.wd.3": "Wednesdays",
  "bld.wd.4": "Thursdays",
  "bld.wd.5": "Fridays",
  "bld.sep": ", ",
  "bld.exTitle": "Why this figure: {what}",
  "bld.exLede": "The inputs, the rule and the arithmetic, line by line.",
  "bld.exAvg": "Average occupancy, as we read it: the mean of the " +
    "daily averages. {sum} (sum of {days} daily averages) / {days} = {v}.",
  "bld.exPeak": "Peak occupancy: the highest count at one time on any " +
    "day read: {v}{on}.",
  "bld.exKwh": "Energy: the sum of the daily kWh over {days} days = " +
    "{v} kWh.",
  "bld.exPer": "kWh per occupant-day, as we read it: {kwh} kWh / {sum} " +
    "occupant-days (the sum of the daily averages) = {v}.",
  "bld.exPerNone": "kWh per occupant-day: not computed, because no " +
    "occupancy was counted.",
  "bld.exDay": "{wd}: {n} days; peak counts add up to {sum}; seats " +
    "{cap} x {n} = {base}; {pct}% of seats. Setting {s}%: {verdict}.",
  "bld.exUnder": "under it, so it is listed",
  "bld.exOk": "not under it",
  "bld.exFew": "fewer than {min} days, so not judged",
  "bld.exZones": "Zones the adapter returned: {n}.",
  "bld.exDays": "Distinct days read, within {w} days up to {date}: {n}.",
  "bld.exTotal": "Energy: the sum of every zone's kWh over those days " +
    "= {v} kWh.",
  "bld.exProps": "Zones with at least one weekday under the setting: " +
    "{n}.",
  "bld.exSetting": "The setting is {s}% of a zone's seats. Whole " +
    "numbers only: the peak counts x 100 must be under {s} x the seats " +
    "of the days.",
  "bld.exBasis": "Basis: the adapter's counts and kWh only. Source: " +
    "{label}.",
  "bld.taskTitle": "Zone {zone}: consider closing on {days}",
  "bld.taskNote": "Zone {zone} is used under {pct}% of its seats on " +
    "{days}. Please look at whether it can be closed on those days. " +
    "This is a question about space, not a finding.",
};

export const AR: Record<string, string> = {
  "bld.title": "المبنى والطاقة",
  "bld.lede": "مدى استخدام كل منطقة وما تستهلكه من طاقة، كأعداد " +
    "وكيلوواط ساعة. لا يُحدَّد أي شخص.",
  "bld.stateLook": "{n} للمراجعة",
  "bld.stateNone": "لا شيء للمراجعة",
  "bld.sourceHead": "مصدر الأرقام",
  "bld.reading": "القراءة من: {label}.",
  "bld.s.zones": "المناطق",
  "bld.s.days": "الأيام المقروءة",
  "bld.s.kwh": "الطاقة المستهلكة (ك.و.س)",
  "bld.s.proposals": "مناطق للمراجعة",
  "bld.s.setting": "إعداد «أقل من»",
  "bld.why": "لماذا هذا الرقم",
  "bld.whyFor": "لماذا هذا الرقم: {what}",
  "bld.tableLabel": "المناطق، آخر أربعة أسابيع",
  "bld.col.zone": "المنطقة",
  "bld.col.avg": "متوسط الإشغال",
  "bld.col.peak": "ذروة الإشغال",
  "bld.col.kwh": "الطاقة (ك.و.س)",
  "bld.col.per": "ك.و.س لكل يوم-شاغل",
  "bld.col.why": "الأرقام",
  "bld.fig.avg": "متوسط الإشغال",
  "bld.fig.peak": "ذروة الإشغال",
  "bld.fig.kwh": "الطاقة",
  "bld.fig.per": "ك.و.س لكل يوم-شاغل",
  "bld.propHead": "مقترحات",
  "bld.propLabel": "مناطق استخدامها دون الإعداد",
  "bld.propose": "تُستخدم {zone} بأقل من {pct}% من مقاعدها في {days}: " +
    "فكّروا في إغلاقها ذلك اليوم.",
  "bld.look": "للمراجعة",
  "bld.booked": "حُجزت المراجعة",
  "bld.left": "تُرك كما هو",
  "bld.book": "احجز المراجعة",
  "bld.skip": "اتركها كما هي",
  "bld.said.book": "حُجزت المراجعة كمهمة.",
  "bld.said.skip": "تُركت كما هي.",
  "bld.said.setting": "حُفظ الإعداد.",
  "bld.setHead": "المستوى الذي تحدده شركتكم",
  "bld.setLabel": "الاستخدام دون، نسبة مئوية من المقاعد",
  "bld.setSave": "احفظ الإعداد",
  "bld.setStart": "هذه قيمة البداية. شركتكم تحدد قيمتها.",
  "bld.setSet": "حددته شركتكم.",
  "bld.emptyTitle": "لا منطقة دون الإعداد",
  "bld.emptyWhy": "كل يوم عمل في كل منطقة يبلغ المستوى الذي حددته " +
    "شركتكم. ارفعوا الإعداد لرؤية الأيام الأهدأ.",
  "bld.basis": "المقروء: لكل منطقة ويوم، متوسط وذروة لعدد الأشخاص " +
    "والطاقة بالكيلوواط ساعة، لا غير. لا يُقرأ أي اسم أو شارة أو " +
    "باب أو واي فاي أو موقع، ولا توجد ميزة للعامل المنفرد أو " +
    "لتنبيهات الأبواب. لا يُحكم على يوم عمل إلا بوجود {min} أيام " +
    "من البيانات أو أكثر. المقترح سؤال عن المساحة؛ ولا يُغلق شيء هنا.",
  "bld.wd.1": "أيام الاثنين",
  "bld.wd.2": "أيام الثلاثاء",
  "bld.wd.3": "أيام الأربعاء",
  "bld.wd.4": "أيام الخميس",
  "bld.wd.5": "أيام الجمعة",
  "bld.sep": "، ",
  "bld.exTitle": "لماذا هذا الرقم: {what}",
  "bld.exLede": "المدخلات والقاعدة والحساب، سطراً سطراً.",
  "bld.exAvg": "متوسط الإشغال كما نقرؤه: متوسط المتوسطات اليومية. " +
    "{sum} (مجموع {days} متوسطات يومية) / {days} = {v}.",
  "bld.exPeak": "ذروة الإشغال: أعلى عدد في وقت واحد في أي يوم مقروء: " +
    "{v}{on}.",
  "bld.exKwh": "الطاقة: مجموع الكيلوواط ساعة اليومي على {days} أيام = " +
    "{v} ك.و.س.",
  "bld.exPer": "ك.و.س لكل يوم-شاغل كما نقرؤه: {kwh} ك.و.س / {sum} " +
    "يوم-شاغل (مجموع المتوسطات اليومية) = {v}.",
  "bld.exPerNone": "ك.و.س لكل يوم-شاغل: غير محسوب لعدم احتساب إشغال.",
  "bld.exDay": "{wd}: {n} أيام؛ مجموع الذروات {sum}؛ المقاعد {cap} × " +
    "{n} = {base}؛ {pct}% من المقاعد. الإعداد {s}%: {verdict}.",
  "bld.exUnder": "دونه، لذا أُدرجت",
  "bld.exOk": "ليس دونه",
  "bld.exFew": "أقل من {min} أيام، لذا لم يُحكم",
  "bld.exZones": "المناطق التي أعادها المحوّل: {n}.",
  "bld.exDays": "الأيام المميزة المقروءة، خلال {w} يوماً حتى {date}: {n}.",
  "bld.exTotal": "الطاقة: مجموع كيلوواط ساعة كل منطقة في تلك الأيام " +
    "= {v} ك.و.س.",
  "bld.exProps": "المناطق التي فيها يوم عمل واحد على الأقل دون " +
    "الإعداد: {n}.",
  "bld.exSetting": "الإعداد {s}% من مقاعد المنطقة. أعداد صحيحة فقط: " +
    "مجموع الذروات × 100 يجب أن يقل عن {s} × مقاعد الأيام.",
  "bld.exBasis": "الأساس: أعداد المحوّل والكيلوواط ساعة فقط. المصدر: " +
    "{label}.",
  "bld.taskTitle": "المنطقة {zone}: فكّروا في إغلاقها في {days}",
  "bld.taskNote": "تُستخدم المنطقة {zone} بأقل من {pct}% من مقاعدها " +
    "في {days}. الرجاء النظر في إمكانية إغلاقها في تلك الأيام. هذا " +
    "سؤال عن المساحة وليس نتيجة.",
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
