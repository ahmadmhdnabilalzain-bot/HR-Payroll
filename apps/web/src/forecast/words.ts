// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word on the forecast page, English and Arabic, one file (the
 * module owns its own text). Each Arabic record is typed
 * `Record<keyof English, string>`, so a missing key fails the compiler,
 * and both languages use the same placeholders. It is a forecast, never
 * booked revenue; no sentence promises a date or a result.
 */
export const EN = {
  "fc.title": "Revenue forecast",
  "fc.badge": "Forecast",
  "fc.lede": "A forecast, not booked revenue, not a sale, and not in " +
    "the ledger. It adds the sales pipeline to project hours at their " +
    "rates, month by month.",
  "fc.outside": "You cannot open this page.",
  "fc.viewLabel": "View of the forecast",
  "fc.best": "Best",
  "fc.expected": "Expected",
  "fc.worst": "Worst",
  "fc.stripLabel": "Months, from the demo month",
  "fc.stripNow": "Demo month",
  "fc.tableLabel": "Forecast by month",
  "fc.col.month": "Month",
  "fc.col.pipe": "Sales pipeline",
  "fc.col.billing": "Project hours",
  "fc.col.total": "Total",
  "fc.why": "Why this figure",
  "fc.hoursLogged": "From hours logged",
  "fc.hoursForecast": "From forecast hours",
  "fc.overdue": "Includes {n} overdue in the pipeline",
  // NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
  "fc.beyond": "Beyond the horizon: {n} open opportunities close after " +
    "{month}, so they are not in these months.",
  "fc.unpriced": "{h} h of people with no rate are not priced.",
  "fc.noPipeline": "No open opportunity is expected this month.",
  "fc.rulesTitle": "How each view is worked out",
  "fc.rule.expected": "Expected: each open opportunity counts its " +
    "value times its stage chance (0 to 100 percent), in the month it " +
    "is expected to close.",
  "fc.rule.best": "Best: each stage chance is raised by {points} " +
    "points, up to {cap} percent.",
  "fc.rule.worst": "Worst: a stage with a chance below {cut} percent " +
    "counts as 0; any other stage keeps its chance.",
  "fc.rule.overdue": "An opportunity expected before {month} is " +
    "counted in {month}, as overdue pipeline.",
  "fc.rule.open": "Only open opportunities count: a won or lost one " +
    "never does.",
  "fc.rule.logged": "Months with logged hours: the billable hours of " +
    "the month, each person at their own rate, else their role's rate.",
  "fc.rule.average": "Later months: per person, the average billable " +
    "hours of the last {n} months with logged hours, at the same " +
    "rate, for active projects only.",
  "fc.rule.hoursExpected": "Expected: those hours as they are.",
  "fc.rule.hoursBest": "Best: those hours plus {pct} percent.",
  "fc.rule.hoursWorst": "Worst: those hours minus {pct} percent.",
  "fc.rule.round": "{project} rounds a part of a fil {mode}.",
  "fc.mode.half-up": "to the nearest, halves up",
  "fc.mode.half-even": "to the nearest, halves to even",
  "fc.mode.down": "down",
  "fc.mode.up": "up",
  "fc.ex.working": "This forecast's working",
  "fc.ex.scope": "Forecast only: not booked revenue, not a sale, not " +
    "in the ledger. No record is changed.",
  "fc.ex.title.pipe": "Sales pipeline, {month}",
  "fc.ex.title.bill": "Project hours, {month}",
  "fc.ex.title.total": "Forecast total, {month}",
  "fc.ex.summary.pipe": "Open opportunities counted in {month}, each at " +
    "its value times the chance of the {view} view.",
  "fc.ex.summary.bill": "Billable hours for {month} at the rate card, " +
    "in the {view} view.",
  "fc.ex.summary.total": "The sales pipeline and the project hours of " +
    "{month}, added, in the {view} view.",
  "fc.ex.result.pipe": "Pipeline part",
  "fc.ex.result.bill": "Hours part",
  "fc.ex.result.total": "Forecast total",
  "fc.ex.pipeRow": "{name}, {stage}, chance {chance} percent",
  "fc.ex.pipeOverdue": "{name}, {stage}, chance {chance} percent " +
    "(overdue)",
  "fc.ex.inputValue": "Value: {name}",
  "fc.ex.fromCrm": "Sales pipeline records",
  "fc.ex.billLogged": "{name}, {project}, {hours} h logged",
  "fc.ex.billAverage": "{name}, {project}, {hours} h forecast",
  "fc.ex.inputRate": "Rate per hour: {name}, {project}",
  "fc.ex.fromRates": "The project's rate card",
  "fc.ex.inputHours": "Billable hours: {name}, {project}",
  "fc.ex.fromHours": "Hours logged in {months}",
  "fc.ex.hoursText": "{h} h",
  "fc.ex.partCrm": "Sales pipeline",
  "fc.ex.partBill": "Project hours",
  "fc.ex.total": "Total",
  "fc.ex.left.won": "Won and lost opportunities are not counted.",
  // NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
  "fc.ex.left.beyond": "Beyond the horizon: {n} open opportunities close " +
    "after {month}, not in these months.",
  "fc.ex.left.unpriced": "{h} h of people with no rate are not " +
    "priced.",
  "fc.ex.left.tax": "No tax, discount or invoice is applied.",
  "fc.ex.left.none": "Nothing is counted for this part.",
} as const;

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "fc.title": "توقعات الإيرادات",
  "fc.badge": "توقع",
  "fc.lede": "توقع وليس إيراداً مثبتاً ولا بيعاً ولا قيداً في دفتر " +
    "الأستاذ. يجمع خط المبيعات مع ساعات المشاريع بأسعارها، شهراً بشهر.",
  "fc.outside": "لا يمكنك فتح هذه الصفحة.",
  "fc.viewLabel": "عرض التوقعات",
  "fc.best": "الأفضل",
  "fc.expected": "المتوقع",
  "fc.worst": "الأسوأ",
  "fc.stripLabel": "الأشهر، من شهر العرض التجريبي",
  "fc.stripNow": "شهر العرض",
  "fc.tableLabel": "التوقعات حسب الشهر",
  "fc.col.month": "الشهر",
  "fc.col.pipe": "خط المبيعات",
  "fc.col.billing": "ساعات المشاريع",
  "fc.col.total": "الإجمالي",
  "fc.why": "لماذا هذا الرقم",
  "fc.hoursLogged": "من الساعات المسجلة",
  "fc.hoursForecast": "من ساعات متوقعة",
  "fc.overdue": "يشمل {n} متأخرة في خط المبيعات",
  // NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
  "fc.beyond": "خارج الأفق: {n} فرص مفتوحة تُغلق بعد {month}، فلا تدخل " +
    "في هذه الأشهر.",
  "fc.unpriced": "{h} ساعة لأشخاص بلا سعر غير مسعّرة.",
  "fc.noPipeline": "لا توجد فرصة مفتوحة متوقعة هذا الشهر.",
  "fc.rulesTitle": "كيف يُحسب كل عرض",
  "fc.rule.expected": "المتوقع: تُحتسب كل فرصة مفتوحة بقيمتها ضرب " +
    "احتمال مرحلتها (من 0 إلى 100 بالمئة)، في الشهر المتوقع إغلاقها فيه.",
  "fc.rule.best": "الأفضل: يُرفع احتمال كل مرحلة {points} نقطة، حتى " +
    "{cap} بالمئة.",
  "fc.rule.worst": "الأسوأ: المرحلة التي احتمالها أقل من {cut} بالمئة " +
    "تُحتسب صفراً، وغيرها يبقى باحتماله.",
  "fc.rule.overdue": "الفرصة المتوقعة قبل {month} تُحتسب في {month} " +
    "بوصفها خطاً متأخراً.",
  "fc.rule.open": "تُحتسب الفرص المفتوحة فقط: لا تُحتسب فرصة رابحة " +
    "أو خاسرة أبداً.",
  "fc.rule.logged": "الأشهر ذات الساعات المسجلة: ساعات الشهر القابلة " +
    "للفوترة، كل شخص بسعره، وإلا فبسعر دوره.",
  "fc.rule.average": "الأشهر اللاحقة: لكل شخص، متوسط الساعات القابلة " +
    "للفوترة في آخر {n} من الأشهر ذات الساعات المسجلة، بالسعر نفسه، " +
    "للمشاريع النشطة فقط.",
  "fc.rule.hoursExpected": "المتوقع: هذه الساعات كما هي.",
  "fc.rule.hoursBest": "الأفضل: هذه الساعات زائد {pct} بالمئة.",
  "fc.rule.hoursWorst": "الأسوأ: هذه الساعات ناقص {pct} بالمئة.",
  "fc.rule.round": "{project} يقرّب جزء الفلس {mode}.",
  "fc.mode.half-up": "إلى الأقرب، والنصف للأعلى",
  "fc.mode.half-even": "إلى الأقرب، والنصف إلى الزوجي",
  "fc.mode.down": "إلى الأسفل",
  "fc.mode.up": "إلى الأعلى",
  "fc.ex.working": "حساب هذا التوقع",
  "fc.ex.scope": "توقع فقط: ليس إيراداً مثبتاً ولا بيعاً ولا قيداً " +
    "في دفتر الأستاذ. لا يتغير أي سجل.",
  "fc.ex.title.pipe": "خط المبيعات، {month}",
  "fc.ex.title.bill": "ساعات المشاريع، {month}",
  "fc.ex.title.total": "إجمالي التوقع، {month}",
  "fc.ex.summary.pipe": "الفرص المفتوحة المحتسبة في {month}، كل منها " +
    "بقيمتها ضرب احتمال {view}.",
  "fc.ex.summary.bill": "الساعات القابلة للفوترة في {month} بأسعار " +
    "جدول الأسعار، في عرض {view}.",
  "fc.ex.summary.total": "خط المبيعات وساعات المشاريع في {month}، " +
    "مجموعين، في عرض {view}.",
  "fc.ex.result.pipe": "جزء خط المبيعات",
  "fc.ex.result.bill": "جزء الساعات",
  "fc.ex.result.total": "إجمالي التوقع",
  "fc.ex.pipeRow": "{name}، {stage}، الاحتمال {chance} بالمئة",
  "fc.ex.pipeOverdue": "{name}، {stage}، الاحتمال {chance} بالمئة " +
    "(متأخرة)",
  "fc.ex.inputValue": "القيمة: {name}",
  "fc.ex.fromCrm": "سجلات خط المبيعات",
  "fc.ex.billLogged": "{name}، {project}، {hours} ساعة مسجلة",
  "fc.ex.billAverage": "{name}، {project}، {hours} ساعة متوقعة",
  "fc.ex.inputRate": "السعر للساعة: {name}، {project}",
  "fc.ex.fromRates": "جدول أسعار المشروع",
  "fc.ex.inputHours": "الساعات القابلة للفوترة: {name}، {project}",
  "fc.ex.fromHours": "الساعات المسجلة في {months}",
  "fc.ex.hoursText": "{h} ساعة",
  "fc.ex.partCrm": "خط المبيعات",
  "fc.ex.partBill": "ساعات المشاريع",
  "fc.ex.total": "الإجمالي",
  "fc.ex.left.won": "الفرص الرابحة والخاسرة غير محتسبة.",
  // NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
  "fc.ex.left.beyond": "خارج الأفق: {n} فرص مفتوحة تُغلق بعد {month}، " +
    "وليست في هذه الأشهر.",
  "fc.ex.left.unpriced": "{h} ساعة لأشخاص بلا سعر غير مسعّرة.",
  "fc.ex.left.tax": "لا تُطبق ضريبة ولا خصم ولا فاتورة.",
  "fc.ex.left.none": "لا شيء محتسب لهذا الجزء.",
};

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
