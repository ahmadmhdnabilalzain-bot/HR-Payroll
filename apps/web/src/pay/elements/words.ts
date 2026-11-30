// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

/**
 * The words of the pay elements and contribution pages, English and
 * Arabic together. A test holds that every key has both, with the same
 * placeholders, and that no text claims an authority accepts a figure.
 * Decisions are "save", "turn on", "end"; never "approved".
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  "na.title": ["Not available", "غير متاح"],
  "na.body": ["Pay elements are for HR and the General Manager. Your " +
    "seat does not open them.", "عناصر الرواتب للموارد البشرية والمدير " +
    "العام. مقعدك لا يفتحها."],
  "list.title": ["Recurring and unit pay", "الأجر الدوري وبالوحدة"],
  "list.lede": ["Earnings that are not the same every month: paid every " +
    "quarter, half year, year or two years; paid per unit; basic worked " +
    "out from an agreed gross; and an air-ticket allowance. Each amount " +
    "and split is the company's own setting, not a rule of law.",
  "مستحقات لا تتكرر بالمبلغ نفسه كل شهر: تُدفع كل ربع سنة أو نصف سنة " +
    "أو سنة أو سنتين، أو حسب الوحدة، أو أساسي يُحسب من إجمالي متفق " +
    "عليه، أو بدل تذكرة سفر. كل مبلغ وتقسيم هو إعداد الشركة نفسها، لا " +
    "قاعدة قانونية."],
  "list.none": ["No pay element yet.", "لا توجد عناصر رواتب بعد."],
  "list.sample": ["Sample, set up with the demo", "نموذج أُعدّ مع العرض"],
  "act.new": ["New pay element", "عنصر رواتب جديد"],
  "act.change": ["Change", "تعديل"],
  "act.save": ["Save", "حفظ"],
  "act.cancel": ["Cancel", "إلغاء"],
  "act.end": ["End after this month", "إنهاء بعد هذا الشهر"],
  "act.on": ["Turn on", "تشغيل"],
  "act.off": ["Turn off", "إيقاف"],
  "act.contrib": ["Contributions by days worked",
    "الاشتراكات حسب أيام العمل"],
  "act.back": ["Back to recurring and unit pay",
    "العودة إلى الأجر الدوري وبالوحدة"],
  "act.why": ["How this is worked out", "كيف يُحسب هذا"],
  "kind.recurring": ["Recurring earning", "مستحق دوري"],
  "kind.unit": ["Paid per unit", "أجر بالوحدة"],
  "kind.air-ticket": ["Air-ticket allowance", "بدل تذكرة سفر"],
  "kind.basic-from-gross": ["Basic from gross", "الأساسي من الإجمالي"],
  "freq.monthly": ["every month", "كل شهر"],
  "freq.quarterly": ["every quarter", "كل ربع سنة"],
  "freq.half-yearly": ["every half year", "كل نصف سنة"],
  "freq.yearly": ["every year", "كل سنة"],
  "freq.biennial": ["every two years", "كل سنتين"],
  "mode.spread": ["spread over the months", "موزّع على الأشهر"],
  "mode.in-month": ["paid in its month", "يُدفع في شهره"],
  "sched.recurring": ["Paid {freq} from {start}", "يُدفع {freq} من {start}"],
  "sched.unit": ["{units} {unit} in the next run, at a rate per unit",
    "{units} {unit} في الكشف القادم، بسعر للوحدة"],
  "sched.air-ticket": ["Ticket value {freq}, {mode}",
    "قيمة التذكرة {freq}، {mode}"],
  "sched.basic-from-gross": ["Split {split}", "التقسيم {split}"],
  "st.active": ["Active", "سارٍ"],
  "st.ended": ["Ended after {month}", "انتهى بعد {month}"],
  "set.title": ["The next pay run", "كشف الرواتب القادم"],
  "set.use": ["Use these elements in the next pay run",
    "استخدام هذه العناصر في كشف الرواتب القادم"],
  "set.useOff": ["Off: the next run does not read them, and no figure " +
    "changes.", "متوقف: الكشف القادم لا يقرؤها، ولا يتغير أي رقم."],
  "set.useOn": ["On: the next run reads the elements due in {month}.",
    "يعمل: الكشف القادم يقرأ العناصر المستحقة في {month}."],
  "set.never": ["Default setting, never changed.",
    "الإعداد الافتراضي، لم يتغير قط."],
  "set.version": ["Version {n}, saved by {name} on {date}.",
    "النسخة {n}، حفظها {name} في {date}."],
  "set.hrOnly": ["Only HR changes the switches.",
    "الموارد البشرية وحدها تغيّر المفاتيح."],
  "next.title": ["Next run: {month}", "الكشف القادم: {month}"],
  "next.off": ["The switch is off, so nothing here reaches the next run.",
    "المفتاح متوقف، فلا يصل شيء من هنا إلى الكشف القادم."],
  "next.none": ["No element is due in {month}.",
    "لا يوجد عنصر مستحق في {month}."],
  "next.total": ["Added to gross pay in {month}",
    "يُضاف إلى إجمالي الأجر في {month}"],
  "next.person": ["Gross before {before}, with the elements {after}",
    "الإجمالي قبل {before}، ومع العناصر {after}"],
  "next.notPaid": ["Not on the next run (left).",
    "ليس في الكشف القادم (غادر)."],
  "next.restructure": ["Restructures pay: gross stays the same",
    "يعيد هيكلة الأجر: يبقى الإجمالي كما هو"],
  "col.person": ["Person", "الشخص"],
  "col.element": ["Element", "العنصر"],
  "col.amount": ["Amount", "المبلغ"],
  "col.status": ["Status", "الحالة"],
  "page.person": ["Person", "الشخص"],
  "page.kind": ["Kind", "النوع"],
  "page.schedule": ["Schedule", "الجدول"],
  "page.from": ["From", "من"],
  "page.to": ["Until", "حتى"],
  "page.open": ["Open-ended", "دون نهاية"],
  "page.next12": ["Months it pays in the next 12",
    "الأشهر التي يُدفع فيها خلال الأشهر الاثني عشر القادمة"],
  "page.noMonths": ["None in the next 12 months.",
    "لا شيء خلال الأشهر الاثني عشر القادمة."],
  "page.inNext": ["In the next run ({month})", "في الكشف القادم ({month})"],
  "page.notDue": ["Not due in {month}", "غير مستحق في {month}"],
  "page.history": ["History", "السجل"],
  "page.created": ["Created by {name} on {date}",
    "أنشأه {name} في {date}"],
  "page.changed": ["Changed by {name} on {date}",
    "عدّله {name} في {date}"],
  "page.endedBy": ["Ended after {month} by {name} on {date}",
    "أنهاه بعد {month} {name} في {date}"],
  "page.endMonth": ["Last month paid", "آخر شهر مدفوع"],
  "page.notFound": ["No pay element with this number.",
    "لا يوجد عنصر رواتب بهذا الرقم."],
  "form.new": ["New pay element", "عنصر رواتب جديد"],
  "form.edit": ["Change {id}", "تعديل {id}"],
  "form.person": ["Person", "الشخص"],
  "form.pick": ["Choose a person", "اختر شخصاً"],
  "form.label": ["Name of the element", "اسم العنصر"],
  "form.kind": ["Kind", "النوع"],
  "form.amount.recurring": ["Amount each time (AED)",
    "المبلغ في كل مرة (درهم)"],
  "form.amount.unit": ["Rate per unit (AED)", "السعر للوحدة (درهم)"],
  "form.amount.air-ticket": ["Ticket value (AED)",
    "قيمة التذكرة (درهم)"],
  "form.amount.basic-from-gross": ["Agreed gross (AED)",
    "الإجمالي المتفق عليه (درهم)"],
  "form.frequency": ["How often", "كم مرة"],
  "form.unit": ["One unit is", "الوحدة هي"],
  "form.units": ["Units in the next run", "الوحدات في الكشف القادم"],
  "form.every": ["Ticket every", "تذكرة كل"],
  "form.mode": ["Paid", "تُدفع"],
  "form.split": ["Split of the gross (per cent, adds up to 100)",
    "تقسيم الإجمالي (نسبة مئوية، مجموعها 100)"],
  "form.start": ["First month", "الشهر الأول"],
  "form.end": ["Last month (optional)", "الشهر الأخير (اختياري)"],
  "form.hrOnly": ["Only HR creates or changes a pay element.",
    "الموارد البشرية وحدها تنشئ عنصر رواتب أو تعدّله."],
  "form.endedNote": ["An ended element is kept as it was and cannot " +
    "change.", "العنصر المنتهي يبقى كما كان ولا يتغير."],
  "why.label": ["Give it a name of 2 to 60 letters.",
    "سمِّه باسم من 2 إلى 60 حرفاً."],
  "why.person": ["Choose the person.", "اختر الشخص."],
  "why.amount": ["Type an amount above 0, with a point for fils.",
    "اكتب مبلغاً أكبر من صفر، بنقطة للفلس."],
  "why.start": ["Choose the first month.", "اختر الشهر الأول."],
  "why.end": ["The last month is on or after the first.",
    "الشهر الأخير في الشهر الأول أو بعده."],
  "why.unit": ["Say what one unit is.", "اذكر ما هي الوحدة."],
  "why.units": ["Units are 0 or more, up to two decimals.",
    "الوحدات صفر أو أكثر، حتى منزلتين عشريتين."],
  "why.parts": ["The split must add up to 100, each part above 0.",
    "يجب أن يكون مجموع التقسيم 100، وكل جزء أكبر من صفر."],
  "toast.created": ["Pay element {id} created.",
    "أُنشئ عنصر الرواتب {id}."],
  "toast.changed": ["Pay element {id} changed.",
    "عُدّل عنصر الرواتب {id}."],
  "toast.ended": ["Pay element {id} ends after {month}.",
    "ينتهي عنصر الرواتب {id} بعد {month}."],
  "toast.setting": ["Setting saved.", "حُفظ الإعداد."],
  "x.scope": ["Company setting, worked out by the payroll engine",
    "إعداد الشركة، يحسبه محرك الرواتب"],
  "x.config": ["The amount, the schedule and the split are the " +
    "company's own setting, not a rule of law.",
  "المبلغ والجدول والتقسيم إعداد الشركة نفسها، لا قاعدة قانونية."],
  "x.rounding": ["Rounded half up once per line; a spread or a split " +
    "puts what is left on its last part, so the parts add up to the " +
    "whole.", "يُقرّب نصفاً إلى الأعلى مرة لكل سطر؛ والتوزيع أو التقسيم " +
    "يضع الباقي على جزئه الأخير، فتساوي الأجزاء الكل."],
  "x.convention": ["engine convention", "اصطلاح المحرك"],
  "x.record": ["Pay element record", "سجل عنصر الرواتب"],
  "x.summary.due": ["{label} pays {freq} from {start}; it is due in " +
    "{month}.", "{label} يُدفع {freq} من {start}؛ وهو مستحق في {month}."],
  "x.summary.unit": ["Units recorded for {month} times the rate per unit.",
    "الوحدات المسجلة لشهر {month} مضروبة في السعر للوحدة."],
  "x.summary.ticket": ["The ticket value {freq}, {mode}.",
    "قيمة التذكرة {freq}، {mode}."],
  "x.summary.split": ["The agreed gross split into basic and the other " +
    "parts.", "الإجمالي المتفق عليه مقسّماً إلى أساسي وبقية الأجزاء."],
  "x.step.each": ["Amount each time", "المبلغ في كل مرة"],
  "x.step.rate": ["Rate per {unit}", "السعر لكل {unit}"],
  "x.step.units": ["Times {units} units, rounded half up",
    "مضروباً في {units} وحدة، مقرّباً نصفاً إلى الأعلى"],
  "x.step.ticket": ["Ticket value", "قيمة التذكرة"],
  "x.step.spread": ["Month {k} of {n}: value / {n}",
    "الشهر {k} من {n}: القيمة / {n}"],
  "x.step.last": ["Month {n} of {n}: what is left of the value",
    "الشهر {n} من {n}: ما تبقى من القيمة"],
  "x.step.inMonth": ["Paid in full in its month",
    "تُدفع كاملة في شهرها"],
  "x.step.gross": ["Agreed gross", "الإجمالي المتفق عليه"],
  "x.step.part": ["{label}: {pct} of the gross", "{label}: {pct} من الإجمالي"],
  "x.step.rest": ["{label}: what is left ({pct})",
    "{label}: ما تبقى ({pct})"],
  "x.step.total": ["In {month}", "في {month}"],
  "c.title": ["Contributions by days worked",
    "الاشتراكات حسب أيام العمل"],
  "c.lede": ["Employee and employer pension contribution lines for a " +
    "month worked only in part. Each value is read from the rule packs " +
    "with its source and status. A value with no source leaves its line " +
    "Not computed, with the reason; no figure is guessed, and nothing " +
    "here says an authority accepts a figure.",
  "سطور اشتراك التقاعد للموظف وصاحب العمل لشهر عُمل جزء منه فقط. تُقرأ " +
    "كل قيمة من حزم القواعد مع مصدرها وحالتها. القيمة التي لا مصدر لها " +
    "تترك سطرها غير محسوب مع السبب؛ لا يُخمَّن أي رقم، ولا شيء هنا يقول " +
    "إن جهة رسمية تقبل رقماً."],
  "c.show": ["Show the contribution lines", "عرض سطور الاشتراكات"],
  "c.showOff": ["Off: the lines are not shown. The rules below are.",
    "متوقف: السطور لا تظهر. القواعد أدناه تظهر."],
  "c.showOn": ["On: the lines are shown for {month}.",
    "يعمل: السطور تظهر لشهر {month}."],
  "c.regime": ["Read under", "القراءة وفق"],
  "c.regimeNote": ["The person's pension law is not on the demo record, " +
    "so you choose which law the lines are read under.",
  "قانون التقاعد للشخص غير مسجل في بيانات العرض، فتختار القانون الذي " +
    "تُقرأ السطور وفقه."],
  "c.scheme.gpssa-dl57": ["Decree-Law 57 of 2023",
    "المرسوم بقانون 57 لسنة 2023"],
  "c.scheme.gpssa-law7": ["Law 7 of 1999", "القانون 7 لسنة 1999"],
  "c.scheme.gcc-national": ["A GCC national", "مواطن خليجي"],
  "c.people": ["UAE nationals in {month}",
    "المواطنون الإماراتيون في {month}"],
  "c.days": ["{n} of {d} days", "{n} من {d} يوماً"],
  "c.partial.none": ["Whole month", "شهر كامل"],
  "c.partial.joining": ["Joined in the month", "انضم خلال الشهر"],
  "c.partial.leaving": ["Left in the month", "غادر خلال الشهر"],
  "c.side.employee": ["Employee contribution", "اشتراك الموظف"],
  "c.side.employer": ["Employer contribution", "اشتراك صاحب العمل"],
  "c.nc": ["Not computed", "غير محسوب"],
  "c.try": ["Try a part month", "جرّب شهراً جزئياً"],
  "c.tryDate": ["Joining or last day", "يوم الانضمام أو آخر يوم"],
  "c.tryCase": ["The date is the", "التاريخ هو"],
  "c.tryNote": ["A what-if: it changes no record and no figure.",
    "افتراض: لا يغيّر أي سجل ولا أي رقم."],
  "c.values": ["The values the lines read", "القيم التي تقرؤها السطور"],
  "c.col.value": ["Value", "القيمة"],
  "c.col.status": ["Status", "الحالة"],
  "c.col.source": ["Source", "المصدر"],
  "c.noSource": ["No source in the rule packs", "لا مصدر في حزم القواعد"],
  "c.override": ["(set for this check)", "(محدد لهذا الفحص)"],
  "c.status.official": ["official", "رسمي"],
  "c.status.secondary": ["secondary", "ثانوي"],
  "c.status.convention": ["convention", "اصطلاح"],
  "c.status.hypothetical": ["hypothetical", "افتراضي"],
  "c.status.unsourced": ["unsourced", "بلا مصدر"],
  "c.reason": ["{label}: no source in the rule packs ({why})",
    "{label}: لا مصدر في حزم القواعد ({why})"],
  "c.why.gpssaContributionSalaryBase": ["Decree-Law 57/2023 Art 5(2) " +
    "says only \"the wage determined by the employment contract\": " +
    "basic, or basic plus allowances, is not settled",
  "المادة 5(2) من المرسوم بقانون 57/2023 تقول فقط \"الأجر المحدد في " +
    "عقد العمل\": لم يُحسم إن كان الأساسي أو الأساسي مع البدلات"],
  "c.why.contribL7JoiningMethod": ["no text read says how Law 7/1999 " +
    "treats the joining month", "لا نص مقروء يبيّن كيف يعامل القانون " +
    "7/1999 شهر الانضمام"],
  "c.why.gcc": ["no text read gives the rule for GCC nationals working " +
    "in the UAE", "لا نص مقروء يعطي القاعدة لمواطني الخليج العاملين في " +
    "الإمارات"],
  "c.why.other": ["not read", "لم يُقرأ"],
  "c.v.base": ["Contribution salary base", "أساس راتب الاشتراك"],
  "c.v.employeeBps": ["Employee rate", "نسبة الموظف"],
  "c.v.employerBps": ["Employer rate", "نسبة صاحب العمل"],
  "c.v.govSupportBps": ["Government support rate", "نسبة الدعم الحكومي"],
  "c.v.govSupportBelow": ["Government support below this salary",
    "الدعم الحكومي تحت هذا الراتب"],
  "c.v.min": ["Lowest contribution salary", "أدنى راتب اشتراك"],
  "c.v.max": ["Highest contribution salary", "أعلى راتب اشتراك"],
  "c.v.method": ["Partial month method", "طريقة الشهر الجزئي"],
  "c.v.rounding": ["Rounding", "التقريب"],
  "c.v.daysBasis": ["How days are counted", "طريقة عدّ الأيام"],
  "c.x.summaryNc": ["Not computed: {n} value(s) the line needs have no " +
    "source in the rule packs.", "غير محسوب: {n} قيمة يحتاجها السطر بلا " +
    "مصدر في حزم القواعد."],
  "c.x.summary": ["The full month's line times the partial month factor.",
    "سطر الشهر الكامل مضروباً في معامل الشهر الجزئي."],
  "c.x.days": ["Days worked", "أيام العمل"],
  "c.x.from": ["Employee record", "سجل الموظف"],
  "c.x.scope": ["UAE pension rules as we read them",
    "قواعد التقاعد في الإمارات كما نقرؤها"],
  "c.x.salary": ["Contribution salary", "راتب الاشتراك"],
  "c.x.full": ["Line for a full month", "السطر لشهر كامل"],
  "c.x.factor": ["Partial month: x {num} / {den}",
    "الشهر الجزئي: × {num} / {den}"],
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
