import { useLocale } from "../../i18n/LocaleProvider";

// NEEDS NATIVE REVIEW: the Arabic is authored by Claude.
/** The words of the calendar focus page. A key is `<area>.<name>`; an
 * Arabic key exists for every English one with the same {placeholders}.
 * Nothing here says "approved": it is a suggestion, booked or left. */
export const EN: Record<string, string> = {
  "t.title": "Calendar focus",
  "t.lede": "Meetings that cut across focus time, and what meetings " +
    "cost. Each is a suggestion to the organiser to consider moving " +
    "it; nothing is declined for anyone.",
  "t.stateNone": "Nothing to look at",
  "t.stateSome": "{n} to look at",
  "f.events": "Meetings in the next {days} days",
  "f.cuts": "Meetings cutting focus time",
  "f.minutes": "Focus minutes cut",
  "f.cost": "Estimated meeting cost",
  "f.notComputed": "Not computed",
  "f.noRates": "Not computed: no grade-band rate is set.",
  "w.btn": "Why this figure",
  "w.btnFor": "Why this figure: {fig}",
  "w.title": "Why this figure: {fig}",
  "w.lede": "The inputs, the rule and the arithmetic, line by line.",
  "s.proposals": "Meetings to consider moving",
  "s.blocks": "My focus blocks",
  "s.teams": "By team",
  "s.rates": "Grade-band hourly rates",
  "p.when": "{date}, {start} to {end}",
  "p.cut": "{n} attendees have focus time here, {min} minutes in all.",
  "p.organiser": "Organiser: {name}",
  "p.you": "You organised this meeting.",
  "p.teams": "Teams: {list}",
  "p.ask": "Ask the organiser to consider moving it",
  "p.keep": "Leave as it is",
  "p.stOpen": "To look at",
  "p.stAsked": "Organiser asked",
  "p.stKept": "Left as it is",
  "p.emptyTitle": "No meeting cuts across focus time",
  "p.emptyWhy": "Nothing in the next fourteen days overlaps a focus " +
    "block in your view.",
  "p.saidAsk": "Task booked for the organiser.",
  "p.saidKeep": "Left as it is.",
  "p.taskTitle": "Consider moving the meeting on {date} at {start}",
  "p.taskNote": "A meeting on {date}, {start} to {end}, overlaps focus " +
    "time that {n} attendees set aside ({min} minutes in all). This is " +
    "a suggestion to consider moving it, not a request to decline. " +
    "Nothing is moved or declined for anyone.",
  "b.emptyTitle": "You have no focus blocks",
  "b.emptyWhy": "Add the hours you want kept free on a weekday.",
  "b.day": "Day",
  "b.from": "From",
  "b.to": "To",
  "b.add": "Add focus block",
  "b.remove": "Remove",
  "b.line": "{day}, {from} to {to}",
  "b.saidAdd": "Focus block added.",
  "b.saidDrop": "Focus block removed.",
  "b.errDay": "Choose a weekday.",
  "b.errTime": "Use times between {a} and {b}.",
  "b.errOrder": "The end must be after the start.",
  "b.note": "Only you set your own focus blocks. Others see counts by " +
    "team, never a person's blocks.",
  "d.0": "Monday", "d.1": "Tuesday", "d.2": "Wednesday",
  "d.3": "Thursday", "d.4": "Friday",
  "tm.team": "Team",
  "tm.people": "People",
  "tm.held": "Meetings held",
  "tm.hours": "Meeting hours",
  "tm.cost": "Estimated cost",
  "tm.cutMeetings": "Meetings cutting focus",
  "tm.cutMinutes": "Focus minutes cut",
  "tm.note": "Teams of fewer than {n} people are added together so " +
    "that no one can be picked out. Teams are in name order, not ranked.",
  "r.grade": "Grade",
  "r.rate": "An hour",
  "r.source": "Source",
  "r.entered": "Set by your company",
  "r.sample": "Sample rate in this demo",
  "r.pick": "Grade to set",
  "r.amount": "Amount an hour (AED)",
  "r.set": "Set rate",
  "r.err": "Enter an amount such as 120 or 120.50.",
  "r.said": "Rate set.",
  "r.note": "A rate for a grade band, set by your company. It is never " +
    "an individual's pay, and meeting cost is an estimate.",
  "basis": "Read from: the company calendar through a port (when, how " +
    "long and who only; no titles, notes or contents), people's own " +
    "focus blocks, and the grade-band rates your company set. A meeting " +
    "cuts focus time when it overlaps a block set for that weekday. It " +
    "is a suggestion to the organiser, never an automatic decline, and " +
    "no one is ranked or scored. Cost is an estimate: the minutes times " +
    "the attendees' grade-band hourly rates.",
  "x.events.rule": "Every meeting the company calendar returns from " +
    "{from} to {to} ({days} days) that includes someone in your view. " +
    "A repeat counts once on each day it falls.",
  "x.events.line": "{date}, {start} to {end}: {n} attendees.",
  "x.events.total": "{n} meetings in all.",
  "x.cuts.rule": "A meeting cuts focus time when it overlaps a focus " +
    "block that an attendee set for that weekday. Only attendees in " +
    "your view are counted.",
  "x.cuts.line": "{date}, {start} to {end}: {n} attendees have focus " +
    "time here ({min} minutes).",
  "x.cuts.total": "{n} meetings cut across focus time.",
  "x.min.rule": "The minutes of each meeting that fall inside an " +
    "attendee's focus block, added over the attendees.",
  "x.min.line": "{date}, {start} to {end}: {min} minutes.",
  "x.min.total": "{sum} = {min} minutes.",
  "x.cost.rule": "Cost of a meeting = its minutes divided by 60, times " +
    "the sum of its attendees' grade-band hourly rates, rounded to the " +
    "nearest fils. The total adds the meetings.",
  "x.cost.rateSet": "Grade {g}: {rate} an hour (set by your company).",
  "x.cost.rateSample": "Grade {g}: {rate} an hour (sample rate in this " +
    "demo).",
  "x.cost.line": "{date}, {start} to {end}: {min} minutes, {n} " +
    "attendees whose rates add to {rates} an hour, gives {cost}.",
  "x.cost.unrated": "{n} attendee places have no rate for their grade " +
    "and are left out.",
  "x.cost.total": "{n} meetings add up to {cost}.",
  "x.cost.none": "Not computed: no grade-band rate applies to any " +
    "attendee.",
  "x.cost.basis": "As we read it: the rates are your company's own " +
    "entry; the figure is an estimate and is not anyone's pay.",
};

export const AR: Record<string, string> = {
  "t.title": "تركيز التقويم",
  "t.lede": "الاجتماعات التي تقطع وقت التركيز وتكلفة الاجتماعات. كل " +
    "منها اقتراح للمنظّم بالنظر في نقلها؛ ولا يُرفض شيء نيابةً عن أحد.",
  "t.stateNone": "لا شيء للنظر فيه",
  "t.stateSome": "{n} للنظر فيها",
  "f.events": "الاجتماعات في الأيام {days} القادمة",
  "f.cuts": "اجتماعات تقطع وقت التركيز",
  "f.minutes": "دقائق التركيز المقطوعة",
  "f.cost": "تكلفة الاجتماعات التقديرية",
  "f.notComputed": "غير محسوب",
  "f.noRates": "غير محسوب: لم تُحدَّد أي أجرة لفئة الدرجات.",
  "w.btn": "لماذا هذا الرقم",
  "w.btnFor": "لماذا هذا الرقم: {fig}",
  "w.title": "لماذا هذا الرقم: {fig}",
  "w.lede": "المدخلات والقاعدة والحساب سطراً بسطر.",
  "s.proposals": "اجتماعات يُنظر في نقلها",
  "s.blocks": "فترات التركيز الخاصة بي",
  "s.teams": "حسب الفريق",
  "s.rates": "أجرة الساعة حسب فئة الدرجات",
  "p.when": "{date}، من {start} إلى {end}",
  "p.cut": "لدى {n} من الحاضرين وقت تركيز هنا، بمجموع {min} دقيقة.",
  "p.organiser": "المنظّم: {name}",
  "p.you": "أنت من نظّم هذا الاجتماع.",
  "p.teams": "الفرق: {list}",
  "p.ask": "اطلب من المنظّم النظر في نقله",
  "p.keep": "اتركه كما هو",
  "p.stOpen": "للنظر فيه",
  "p.stAsked": "تم سؤال المنظّم",
  "p.stKept": "تُرك كما هو",
  "p.emptyTitle": "لا يوجد اجتماع يقطع وقت التركيز",
  "p.emptyWhy": "لا شيء في الأيام الأربعة عشر القادمة يتداخل مع فترة " +
    "تركيز ضمن نطاقك.",
  "p.saidAsk": "تم حجز مهمة للمنظّم.",
  "p.saidKeep": "تُرك كما هو.",
  "p.taskTitle": "النظر في نقل الاجتماع يوم {date} الساعة {start}",
  "p.taskNote": "اجتماع يوم {date} من {start} إلى {end} يتداخل مع وقت " +
    "تركيز خصّصه {n} من الحاضرين (بمجموع {min} دقيقة). هذا اقتراح " +
    "للنظر في نقله، وليس طلباً بالرفض. لا يُنقل شيء ولا يُرفض نيابةً " +
    "عن أحد.",
  "b.emptyTitle": "ليست لديك فترات تركيز",
  "b.emptyWhy": "أضف الساعات التي تريد إبقاءها خالية في يوم عمل.",
  "b.day": "اليوم",
  "b.from": "من",
  "b.to": "إلى",
  "b.add": "إضافة فترة تركيز",
  "b.remove": "إزالة",
  "b.line": "{day}، من {from} إلى {to}",
  "b.saidAdd": "أُضيفت فترة التركيز.",
  "b.saidDrop": "أُزيلت فترة التركيز.",
  "b.errDay": "اختر يوم عمل.",
  "b.errTime": "استخدم أوقاتاً بين {a} و{b}.",
  "b.errOrder": "يجب أن تكون النهاية بعد البداية.",
  "b.note": "أنت وحدك تحدد فترات تركيزك. يرى الآخرون أعداداً حسب " +
    "الفريق فقط، ولا يرون فترات أي شخص.",
  "d.0": "الاثنين", "d.1": "الثلاثاء", "d.2": "الأربعاء",
  "d.3": "الخميس", "d.4": "الجمعة",
  "tm.team": "الفريق",
  "tm.people": "الأشخاص",
  "tm.held": "الاجتماعات المعقودة",
  "tm.hours": "ساعات الاجتماعات",
  "tm.cost": "التكلفة التقديرية",
  "tm.cutMeetings": "اجتماعات تقطع التركيز",
  "tm.cutMinutes": "دقائق التركيز المقطوعة",
  "tm.note": "تُجمع الفرق التي يقل عدد أفرادها عن {n} معاً حتى لا " +
    "يمكن تمييز أحد. الفرق مرتبة بالاسم وليست مرتبة بالأداء.",
  "r.grade": "الدرجة",
  "r.rate": "الساعة",
  "r.source": "المصدر",
  "r.entered": "حدّدتها شركتكم",
  "r.sample": "أجرة نموذجية في هذا العرض",
  "r.pick": "الدرجة المراد تحديدها",
  "r.amount": "المبلغ للساعة (درهم)",
  "r.set": "تحديد الأجرة",
  "r.err": "أدخل مبلغاً مثل 120 أو 120.50.",
  "r.said": "تم تحديد الأجرة.",
  "r.note": "أجرة لفئة من الدرجات تحدّدها شركتكم. وهي ليست أجر أي " +
    "فرد، وتكلفة الاجتماع تقدير.",
  "basis": "المصدر: تقويم الشركة عبر منفذ (الموعد والمدة والحاضرون " +
    "فقط، دون عناوين أو ملاحظات أو محتوى)، وفترات التركيز التي حدّدها " +
    "الأشخاص بأنفسهم، وأجور فئات الدرجات التي حدّدتها شركتكم. يقطع " +
    "الاجتماع وقت التركيز حين يتداخل مع فترة حُدّدت لذلك اليوم. هو " +
    "اقتراح للمنظّم وليس رفضاً تلقائياً، ولا يُرتَّب أو يُقيَّم أحد. " +
    "التكلفة تقدير: الدقائق مضروبة في أجور ساعة الحاضرين حسب فئة " +
    "درجاتهم.",
  "x.events.rule": "كل اجتماع يعيده تقويم الشركة من {from} إلى {to} " +
    "({days} يوماً) ويضم أحداً ضمن نطاقك. يُحسب التكرار مرة واحدة في " +
    "كل يوم يقع فيه.",
  "x.events.line": "{date}، من {start} إلى {end}: {n} حاضرين.",
  "x.events.total": "{n} اجتماعات في المجموع.",
  "x.cuts.rule": "يقطع الاجتماع وقت التركيز حين يتداخل مع فترة تركيز " +
    "حدّدها أحد الحاضرين لذلك اليوم. يُحتسب الحاضرون ضمن نطاقك فقط.",
  "x.cuts.line": "{date}، من {start} إلى {end}: لدى {n} من الحاضرين " +
    "وقت تركيز هنا ({min} دقيقة).",
  "x.cuts.total": "{n} اجتماعات تقطع وقت التركيز.",
  "x.min.rule": "دقائق كل اجتماع التي تقع داخل فترة تركيز أحد " +
    "الحاضرين، مجموعة على الحاضرين.",
  "x.min.line": "{date}، من {start} إلى {end}: {min} دقيقة.",
  "x.min.total": "{sum} = {min} دقيقة.",
  "x.cost.rule": "تكلفة الاجتماع = دقائقه مقسومة على 60، مضروبة في " +
    "مجموع أجور ساعة الحاضرين حسب فئة درجاتهم، مقرّبة إلى أقرب فلس. " +
    "المجموع يجمع الاجتماعات.",
  "x.cost.rateSet": "الدرجة {g}: {rate} للساعة (حدّدتها شركتكم).",
  "x.cost.rateSample": "الدرجة {g}: {rate} للساعة (أجرة نموذجية في هذا " +
    "العرض).",
  "x.cost.line": "{date}، من {start} إلى {end}: {min} دقيقة، {n} " +
    "حاضرين مجموع أجورهم {rates} للساعة، فيكون {cost}.",
  "x.cost.unrated": "لا توجد أجرة لدرجة {n} من أماكن الحضور، فهي " +
    "مستثناة.",
  "x.cost.total": "{n} اجتماعات تبلغ {cost}.",
  "x.cost.none": "غير محسوب: لا تنطبق أجرة فئة درجات على أي حاضر.",
  "x.cost.basis": "كما نفهمه: الأجور من إدخال شركتكم؛ والرقم تقدير " +
    "وليس أجر أي شخص.",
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
