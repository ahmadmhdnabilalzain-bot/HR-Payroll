import { useLocale } from "../../i18n/LocaleProvider";

/**
 * Words of the Pension contributions and DEWS statement reports, in
 * English and Arabic. Figures are "as we read it" with their source;
 * nothing here says an authority accepts or checks a figure. Decisions
 * are "sign off". British spelling.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "p.title": "Pension contributions",
  "p.blurb": "What do we owe GPSSA for UAE nationals, as we read it?",
  "p.off": "Compute pension is off, so no pension is worked out and no " +
    "figure is shown. HR or the general manager can turn it on in Pay " +
    "settings.",
  "off.open": "Open Pay settings",
  "p.figure": "Employer pays",
  "p.person": "Person",
  "p.site": "Site and emirate",
  "p.cohort": "Cohort",
  "p.salary": "Contribution salary",
  "p.employee": "Employee share",
  "p.employer": "Employer share",
  "p.gov": "Government support (2.5%)",
  "p.payable": "Employer payable",
  "p.status": "Status",
  "p.l7": "Law 7, 5%",
  "p.dl57": "Decree-Law 57, 11%",
  "p.noCohort": "Not recorded",
  "p.noEmirate": "emirate not recorded",
  "p.computed": "Computed, as we read it",
  "p.total": "Total, computed rows only ({n})",
  "p.none": "No UAE national on the payroll.",
  "p.due": "Due from {from} to {to}; after that, 0.1% a day late, as we " +
    "read it (Decree-Law 57 of 2023, Arts 10 to 12; GPSSA FAQ).",
  "p.skipped": "{n} not computed: listed with the reason, never as zero " +
    "and left out of the totals.",
  "p.source": "Sources: Decree-Law 57 of 2023 (Arts 4, 5), Law 7 of " +
    "1999, GPSSA pages. No authority has checked these figures.",
  "d.title": "DEWS statement",
  "d.blurb": "What does the DIFC employer owe the DEWS plan this month?",
  "d.off": "DIFC employer is off, so no DEWS contribution is worked out " +
    "and no figure is shown. HR or the general manager can turn it on " +
    "in Pay settings.",
  "d.figure": "Employer contribution",
  "d.person": "Person",
  "d.joined": "Joined",
  "d.tier": "Tier",
  "d.base": "Basic wage used",
  "d.amount": "Employer contribution",
  "d.dueBy": "Due by",
  "d.status": "Status",
  "d.first": "5.83%, first 5 years",
  "d.later": "8.33%, later years",
  "d.split": "5.83% then 8.33% (changes this month)",
  "d.computed": "Computed, as we read it",
  "d.nothing": "Nothing due this month",
  "d.national": "Not computed: UAE and GCC nationals are covered by the " +
    "federal pension fund; a DEWS top-up applies only above a " +
    "threshold and its start date was not found on an official page " +
    "(DIFC Employment Law Art 65(3), 66(7)(c)).",
  "d.total": "Total, computed rows only ({n})",
  "d.none": "No one is covered by the DIFC employer setting.",
  "d.skipped": "{n} not computed: listed with the reason, never as zero " +
    "and left out of the total.",
  "d.source": "Sources: DIFC Employment Law, DIFC Law No. 2 of 2019, " +
    "Art 66(7), (8) and (17), as we read it. No authority has checked " +
    "these figures.",
  "d.dueLine": "Each month's contribution is due by the 21st of the " +
    "next month, as we read it.",
  "g.title": "GCC nationals: home-country scheme",
  "g.person": "Person",
  "g.home": "Home country",
  "g.status": "Status",
  "g.employee": "Employee share",
  "g.employer": "Employer pays",
  "g.homeNone": "Not recorded",
  "g.computed": "Computed, as we read it",
  "g.notComputed": "Not computed",
  "g.total": "GCC totals, computed rows only ({n})",
  "g.note": "Kept apart from the UAE national figures above and not " +
    "added to them. As we read it, from the GPSSA's GCC nationals " +
    "page and Cabinet Resolution 64 of 2024 (Art 2). No authority " +
    "has checked these figures.",
  "g.skipped": "{n} not computed: listed with the reason, never as " +
    "zero and left out of the GCC totals.",
} as const;

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "p.title": "اشتراكات المعاش",
  "p.blurb": "ما المستحق للهيئة عن المواطنين، كما نفهمه؟",
  "p.off": "احتساب المعاش متوقف، فلا يُحسب معاش ولا تظهر أرقام. يمكن " +
    "للموارد البشرية أو المدير العام تشغيله من إعدادات الرواتب.",
  "off.open": "افتح إعدادات الرواتب",
  "p.figure": "يدفع صاحب العمل",
  "p.person": "الشخص",
  "p.site": "الموقع والإمارة",
  "p.cohort": "الفئة",
  "p.salary": "راتب الاشتراك",
  "p.employee": "حصة الموظف",
  "p.employer": "حصة صاحب العمل",
  "p.gov": "دعم الحكومة (2.5%)",
  "p.payable": "المستحق على صاحب العمل",
  "p.status": "الحالة",
  "p.l7": "قانون 7، 5%",
  "p.dl57": "مرسوم بقانون 57، 11%",
  "p.noCohort": "غير مسجلة",
  "p.noEmirate": "الإمارة غير مسجلة",
  "p.computed": "محسوب، كما نفهمه",
  "p.total": "المجموع، الصفوف المحسوبة فقط ({n})",
  "p.none": "لا يوجد مواطن إماراتي في الرواتب.",
  "p.due": "يستحق من {from} إلى {to}؛ وبعدها 0.1% عن كل يوم تأخير، " +
    "كما نفهمه (مرسوم بقانون 57 لسنة 2023، المواد 10 إلى 12).",
  "p.skipped": "{n} غير محسوب: مذكور مع السبب، لا كصفر، ومستبعد من " +
    "المجاميع.",
  "p.source": "المصادر: مرسوم بقانون 57 لسنة 2023 (المادتان 4 و5)، " +
    "قانون 7 لسنة 1999، صفحات الهيئة. لم تراجع أي جهة هذه الأرقام.",
  "d.title": "كشف ديوز",
  "d.blurb": "ما المستحق على صاحب العمل في المركز لخطة ديوز هذا الشهر؟",
  "d.off": "صاحب العمل في المركز متوقف، فلا تُحسب مساهمة ديوز ولا " +
    "تظهر أرقام. يمكن للموارد البشرية أو المدير العام تشغيله من " +
    "إعدادات الرواتب.",
  "d.figure": "مساهمة صاحب العمل",
  "d.person": "الشخص",
  "d.joined": "تاريخ الالتحاق",
  "d.tier": "الشريحة",
  "d.base": "الراتب الأساسي المستخدم",
  "d.amount": "مساهمة صاحب العمل",
  "d.dueBy": "تستحق بحلول",
  "d.status": "الحالة",
  "d.first": "5.83%، أول 5 سنوات",
  "d.later": "8.33%، السنوات اللاحقة",
  "d.split": "5.83% ثم 8.33% (تتغير هذا الشهر)",
  "d.computed": "محسوب، كما نفهمه",
  "d.nothing": "لا يستحق شيء هذا الشهر",
  "d.national": "غير محسوب: يشمل الصندوق الاتحادي المواطنين ومواطني " +
    "دول الخليج؛ ولا تنطبق مساهمة ديوز التكميلية إلا فوق حد، ولم نجد " +
    "تاريخ بدئها في صفحة رسمية (قانون العمل في المركز، المادتان " +
    "65(3) و66(7)(ج)).",
  "d.total": "المجموع، الصفوف المحسوبة فقط ({n})",
  "d.none": "لا أحد يشمله إعداد صاحب العمل في المركز.",
  "d.skipped": "{n} غير محسوب: مذكور مع السبب، لا كصفر، ومستبعد من " +
    "المجموع.",
  "d.source": "المصادر: قانون العمل في المركز رقم 2 لسنة 2019، المادة " +
    "66 (7) و(8) و(17)، كما نفهمه. لم تراجع أي جهة هذه الأرقام.",
  "d.dueLine": "تستحق مساهمة كل شهر بحلول اليوم 21 من الشهر التالي، " +
    "كما نفهمه.",
  // NEEDS NATIVE REVIEW
  "g.title": "مواطنو دول الخليج: نظام البلد الأصلي",
  "g.person": "الشخص",
  "g.home": "البلد الأصلي",
  "g.status": "الحالة",
  "g.employee": "حصة الموظف",
  "g.employer": "يدفع صاحب العمل",
  "g.homeNone": "غير مسجل",
  "g.computed": "محسوب، كما نفهمه",
  "g.notComputed": "غير محسوب",
  "g.total": "مجاميع دول الخليج، الصفوف المحسوبة فقط ({n})",
  "g.note": "منفصلة عن أرقام المواطنين الإماراتيين أعلاه وغير مضافة " +
    "إليها. كما نفهمه، من صفحة مواطني دول الخليج لدى الهيئة وقرار " +
    "مجلس الوزراء 64 لسنة 2024 (المادة 2). لم تراجع أي جهة هذه " +
    "الأرقام.",
  "g.skipped": "{n} غير محسوب: مذكور مع السبب، لا كصفر، ومستبعد من " +
    "مجاميع دول الخليج.",
};

function fill(text: string, v: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));
}

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k], v);

/** The reports' words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
