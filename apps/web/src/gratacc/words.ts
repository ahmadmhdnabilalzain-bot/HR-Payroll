import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the gratuity liability page, in English and Arabic.
 * Each figure is "computed entitlement": the engine's labour-law
 * formula run as if the person left on the day, never "the legal
 * liability", and no claim that a regulator or auditor accepts it.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "page.title": "Gratuity liability by date or range",
  "page.lede": "What each person's end-of-service gratuity comes to on " +
    "a date, or how it moved over a range, from the engine.",
  "page.basis": "Computed entitlement: the labour-law formula run on the " +
    "last basic wage, as if the person left on the day. Not a statement " +
    "of what the law requires of the company.",
  "range.title": "Date or range",
  "range.from": "From", "range.to": "To",
  "range.one": "One date: set both to the same day.",
  "range.bad-date": "Enter both dates.",
  "range.reversed": "The range ends before it starts.",
  "sum.opening": "At the start ({date})",
  "sum.closing": "At the end ({date})",
  "sum.change": "Change over the range",
  "sum.people": "People counted",
  "col.person": "Person", "col.dept": "Department",
  "col.opening": "At the start", "col.closing": "At the end",
  "col.change": "Change", "col.note": "Note",
  "col.total": "Total",
  "out.paid": "", "out.not-eligible": "Under one year: nothing yet",
  "out.not-applicable": "Not applicable: UAE national",
  "out.refused": "Not computed: no sourced rule",
  "out.left": "Left", "out.not-started": "Not started yet",
  "csv.title": "Gratuity liability",
  "csv.period": "{from} to {to}",
  "x.title": "Gratuity at the end of the range",
  "x.totalTitle": "Gratuity liability, all people",
  "x.summary": "The engine's gratuity as if {name} left on {date}, " +
    "less the same figure on {start}.",
  "x.totalSummary": "The sum of each person's computed entitlement on " +
    "{date}.",
  "x.joined": "Joined", "x.basic": "Last basic wage a month",
  "x.class": "Worker class", "x.from": "Employee record",
  "x.start": "At the start", "x.change": "Change over the range",
  "x.end": "At the end", "x.scope": "UAE mainland rules, as the rule " +
    "pack reads them",
  "x.rule": "Rule pack value {key}", "x.method": "Accrual method",
  "x.people": "{n} people",
  "post.title": "Posting to the ledger",
  "post.off": "Off. The signed-off pay run posts no gratuity accrual: " +
    "the ledger and its totals stay as they are.",
  "post.on": "On. Each signed-off pay run posts the month's gratuity " +
    "accrual (5210 Gratuity debit, 2210 Gratuity provision credit), " +
    "once per run.",
  "post.method": "Accrual method",
  "post.statutory-entitlement": "Statutory entitlement",
  "post.accrue-from-joining": "Accrue from joining",
  "post.methodText.statutory-entitlement": "The engine's figure as if " +
    "each person left on the day. Under one year it is nothing.",
  "post.methodText.accrue-from-joining": "Before the first year the " +
    "charge builds in a straight line towards the first year's figure.",
  "post.toggle": "Post the gratuity accrual after each signed-off run",
  "post.save": "Save the setting", "post.saved": "Setting saved.",
  "post.gmOnly": "The General manager changes this setting.",
  "post.log": "Last changed by {name} on {date}.",
  "post.run": "This month's accrual ({month})",
  "post.unsigned": "The pay run is not signed off yet: nothing to post.",
  "post.up": "Charge", "post.down": "Released",
  "post.journal": "Open the journal",
  "post.notPosted": "Not posted: the setting is off.",
  "post.nothing": "No movement this month: nothing to post.",
  "post.opening": "The provision held before the ledger's window is " +
    "taken as booked; this posts the month's movement only.",
  "post.explain": "How this month's accrual is worked out",
  "post.xTitle": "Gratuity accrual for the run",
  "post.xSummary": "Each person's entitlement on {end} less the one on " +
    "{start}, added up; charges and releases are kept apart.",
  "post.key": "Posted once per run, key {key}.",
  "flags.title": "Named, not counted",
  "page.none": "No one is counted in this range.",
  "page.back": "Back to Reports",
};

export const AR: Record<keyof typeof EN, string> = {
  "page.title": "التزام مكافأة نهاية الخدمة حسب التاريخ أو الفترة",
  "page.lede": "ما تبلغه مكافأة نهاية الخدمة لكل شخص في تاريخ، أو كيف " +
    "تغيّرت خلال فترة، من المحرّك.",
  "page.basis": "استحقاق محسوب: معادلة قانون العمل على آخر أجر أساسي، " +
    "كأن الشخص غادر في ذلك اليوم. ليس بيانًا بما يفرضه القانون على الشركة.",
  "range.title": "تاريخ أو فترة",
  "range.from": "من", "range.to": "إلى",
  "range.one": "تاريخ واحد: اجعل الحقلين اليوم نفسه.",
  "range.bad-date": "أدخل التاريخين.",
  "range.reversed": "تنتهي الفترة قبل أن تبدأ.",
  "sum.opening": "في البداية ({date})",
  "sum.closing": "في النهاية ({date})",
  "sum.change": "التغيّر خلال الفترة",
  "sum.people": "عدد الأشخاص",
  "col.person": "الشخص", "col.dept": "القسم",
  "col.opening": "في البداية", "col.closing": "في النهاية",
  "col.change": "التغيّر", "col.note": "ملاحظة",
  "col.total": "الإجمالي",
  "out.paid": "", "out.not-eligible": "أقل من سنة: لا شيء بعد",
  "out.not-applicable": "لا ينطبق: مواطن إماراتي",
  "out.refused": "غير محسوب: لا قاعدة موثّقة",
  "out.left": "غادر", "out.not-started": "لم يبدأ بعد",
  "csv.title": "التزام مكافأة نهاية الخدمة",
  "csv.period": "{from} إلى {to}",
  "x.title": "المكافأة في نهاية الفترة",
  "x.totalTitle": "التزام مكافأة نهاية الخدمة، جميع الأشخاص",
  "x.summary": "مكافأة المحرّك كأن {name} غادر في {date}، مطروحًا منها " +
    "المبلغ نفسه في {start}.",
  "x.totalSummary": "مجموع الاستحقاق المحسوب لكل شخص في {date}.",
  "x.joined": "تاريخ الالتحاق", "x.basic": "آخر أجر أساسي شهري",
  "x.class": "فئة العامل", "x.from": "سجل الموظف",
  "x.start": "في البداية", "x.change": "التغيّر خلال الفترة",
  "x.end": "في النهاية", "x.scope": "قواعد البر الرئيسي في الإمارات، " +
    "كما تقرؤها حزمة القواعد",
  "x.rule": "قيمة حزمة القواعد {key}", "x.method": "طريقة الاستحقاق",
  "x.people": "{n} أشخاص",
  "post.title": "الترحيل إلى دفتر الأستاذ",
  "post.off": "متوقف. كشف الرواتب الموقَّع لا يرحّل استحقاق المكافأة: " +
    "يبقى الدفتر ومجاميعه كما هي.",
  "post.on": "مفعّل. كل كشف رواتب موقَّع يرحّل استحقاق المكافأة للشهر " +
    "(مدين 5210 المكافأة، دائن 2210 مخصص المكافأة)، مرة واحدة لكل كشف.",
  "post.method": "طريقة الاستحقاق",
  "post.statutory-entitlement": "الاستحقاق النظامي",
  "post.accrue-from-joining": "الاستحقاق من تاريخ الالتحاق",
  "post.methodText.statutory-entitlement": "رقم المحرّك كأن كل شخص غادر " +
    "في ذلك اليوم. قبل السنة الأولى لا شيء.",
  "post.methodText.accrue-from-joining": "قبل السنة الأولى يتزايد " +
    "المبلغ خطيًا نحو رقم السنة الأولى.",
  "post.toggle": "رحّل استحقاق المكافأة بعد كل كشف رواتب موقَّع",
  "post.save": "احفظ الإعداد", "post.saved": "حُفظ الإعداد.",
  "post.gmOnly": "يغيّر المدير العام هذا الإعداد.",
  "post.log": "آخر تغيير بواسطة {name} في {date}.",
  "post.run": "استحقاق هذا الشهر ({month})",
  "post.unsigned": "كشف الرواتب غير موقَّع بعد: لا شيء للترحيل.",
  "post.up": "مصروف", "post.down": "محرَّر",
  "post.journal": "افتح القيد",
  "post.notPosted": "غير مرحَّل: الإعداد متوقف.",
  "post.nothing": "لا حركة هذا الشهر: لا شيء للترحيل.",
  "post.opening": "يُعدّ المخصص المحتفظ به قبل نافذة الدفتر مسجَّلًا؛ " +
    "هذا يرحّل حركة الشهر فقط.",
  "post.explain": "كيف يُحسب استحقاق هذا الشهر",
  "post.xTitle": "استحقاق المكافأة للكشف",
  "post.xSummary": "استحقاق كل شخص في {end} مطروحًا منه استحقاقه في " +
    "{start}، مجموعًا؛ يُفصل المصروف عن المحرَّر.",
  "post.key": "يُرحَّل مرة واحدة لكل كشف، المفتاح {key}.",
  "flags.title": "مذكورون، غير محسوبين",
  "page.none": "لا أحد محسوب في هذه الفترة.",
  "page.back": "العودة إلى التقارير",
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill(((lang === "ar" ? AR : EN) as Record<string, string>)[k] ?? k, v);

export function useWords(): Say {
  return sayIn(useLocale().lang);
}
