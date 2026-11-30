import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of the pension (GPSSA) and DEWS (DIFC) screens, in English
 * and Arabic. Figures are "as we read it" with their source; nothing
 * here says an authority accepts or checks a figure. Decisions are
 * "sign off". British spelling.
 */
// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
export const EN = {
  "set.title": "Pension and DEWS",
  "set.lede": "Both settings are off until HR or the general manager " +
    "turns one on. Each save is a new version; nothing earlier changes.",
  "set.compute": "Compute pension",
  "set.computeHelp": "Works out the GPSSA pension of UAE nationals, as " +
    "we read the law, from each person's first-insured date and the " +
    "site's emirate. Pension for sites in Abu Dhabi stays Not computed: " +
    "the Abu Dhabi Pension Fund covers them and its rates were not " +
    "found on an official page.",
  "set.difc": "DIFC employer",
  "set.difcHelp": "Works out the DEWS employer contribution for " +
    "expatriate staff, as we read the DIFC Employment Law, due by the " +
    "21st of the next month. UAE and GCC nationals stay Not computed.",
  "set.save": "Save pension settings",
  "set.saved": "Pension settings saved.",
  "set.version": "Version {n}, saved on {on}.",
  "set.none": "No version saved yet: both are off.",
  "rec.title": "Pension record of each UAE national",
  "rec.off": "Compute pension is off, so nothing is computed. HR or the " +
    "general manager can turn it on in Pay settings.",
  "rec.ledeOn": "Compute pension is on: a national's payslip shows " +
    "pension worked out as we read it where the fund and the " +
    "first-insured date are known; otherwise it stays Not computed, " +
    "with the reason.",
  "rec.asRead": "As we read it, from the law's own text: Decree-Law 57 " +
    "of 2023 (Arts 4 and 5), Law 7 of 1999 (Arts 1 and 2) and the " +
    "GPSSA's pages. No authority has checked these figures.",
  "rec.person": "Person",
  "rec.site": "Site",
  "rec.emirate": "Emirate",
  "rec.fund": "Fund",
  "rec.cohort": "First insured",
  "rec.cohortFor": "First insured: {name}",
  "rec.status": "Status",
  "rec.employee": "Employee share",
  "rec.employer": "Employer pays",
  "rec.gov": "Government support",
  "rec.totals": "Computed rows",
  "rec.saved": "Pension record saved.",
  "rec.none": "No UAE national on the payroll.",
  "co.none": "Not recorded",
  "co.l7": "Before 31 October 2023 (Law 7, 5%)",
  "co.dl57": "On or after 31 October 2023 (Decree-Law 57, 11%)",
  "fund.gpssa": "GPSSA (federal)",
  "fund.adpf": "Abu Dhabi Pension Fund",
  "fund.unknown": "Not known until the emirate is recorded",
  "st.computed": "Computed, as we read it",
  "st.notComputed": "Not computed",
  "slip.title": "Pension and DEWS, as we read it",
  "slip.lede": "This run was made without pension. These lines are " +
    "worked out on top of it; the run's own figures above are unchanged.",
  "slip.employee": "Pension (employee share)",
  "slip.netAfter": "Net pay with pension",
  "slip.employer": "Employer pension contribution",
  "slip.gov": "Government support",
  "slip.employerNote": "Employer lines are paid by the employer and " +
    "are not taken from pay.",
  "slip.dews": "DEWS employer contribution",
  "slip.due": "Due by {date}.",
  "slip.foot": "Pension is worked out as we read the law, on top of " +
    "this run; the run itself was made without it.",
  "dews.national": "Not computed: UAE and GCC nationals are covered by " +
    "the federal pension fund; a DEWS top-up applies only above a " +
    "threshold and its start date was not found on an official page " +
    "(DIFC Employment Law Art 65(3), 66(7)(c)).",
  "ex.scope": "UAE pension and DIFC rules, as we read them",
  "ex.asRead": "as we read it",
  "ex.from": "Employee record",
  "ex.sumEmployee": "The employee pays {pct} of the pension " +
    "contribution salary.",
  "ex.sumNet": "Net pay in the run, less the employee's pension share.",
  "ex.sumEmployer": "The employer's share, less the part the " +
    "government bears.",
  "ex.sumGov": "The government bears part of the employer's share where " +
    "the rule applies.",
  "ex.sumDews": "The employer pays a share of the Monthly Basic Wage " +
    "into the DEWS plan, due by {date}.",
  "step.raw": "Basic and contract allowances",
  "step.salary": "Contribution salary, within the limits",
  "step.rate": "Rate",
  "step.netBefore": "Net pay in the run",
  "step.lessEmployee": "Less pension (employee share)",
  "step.employerGross": "Employer share before support",
  "step.lessGov": "Less government support",
  "step.dewsBase": "Monthly Basic Wage for DEWS",
  "step.due": "Due by",
  "r.employeeBps": "The employee pays {v} of the contribution salary.",
  "r.employerBps": "The employer's share is {v} of the contribution " +
    "salary.",
  "r.govBps": "The government bears {v} of the employer's share.",
  "r.govBelow": "Government support applies below a salary of {v}.",
  "r.min": "The contribution salary is at least {v}.",
  "r.max": "The contribution salary is at most {v}.",
  "r.lastFull": "A part month at the end counts as a full month.",
  "r.lastNone": "Nothing is due for a part month at the end.",
  "r.fixing": "The salary is fixed in January, or in the joining month.",
  "r.base": "The salary is the basic plus the contract allowances.",
  "r.dewsFirst": "The employer pays {v} of the Monthly Basic Wage in " +
    "the first years.",
  "r.dewsLater": "Then {v} for each further year.",
  "r.dewsYears": "The first rate applies for {v} years of service.",
  "r.dewsFloor": "The Monthly Basic Wage is at least {v} of the wage.",
  "r.dewsDivisor": "A day's basic is the yearly basic divided by {v}.",
  "r.dewsDue": "Payment is due by day {v} of the next month.",
};

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

export const AR: Record<WordKey, string> = {
  "set.title": "المعاش وخطة ديوز",
  "set.lede": "الإعدادان مغلقان حتى تفتح الموارد البشرية أو المدير العام " +
    "أحدهما. كل حفظ نسخة جديدة؛ ولا يتغير شيء سابق.",
  "set.compute": "احتساب المعاش",
  "set.computeHelp": "يحتسب معاش الهيئة الاتحادية للمواطنين الإماراتيين " +
    "كما نفهم القانون، من تاريخ أول تأمين للشخص وإمارة الموقع. يبقى معاش " +
    "مواقع أبوظبي «غير محسوب»: يشملها صندوق أبوظبي للمعاشات ولم نجد " +
    "نسبه في صفحة رسمية.",
  "set.difc": "صاحب عمل في مركز دبي المالي العالمي",
  "set.difcHelp": "يحتسب مساهمة صاحب العمل في خطة ديوز للموظفين " +
    "الوافدين كما نفهم قانون التوظيف في المركز، وتستحق بحلول اليوم 21 " +
    "من الشهر التالي. يبقى المواطنون الإماراتيون والخليجيون «غير محسوب».",
  "set.save": "حفظ إعدادات المعاش",
  "set.saved": "حُفظت إعدادات المعاش.",
  "set.version": "النسخة {n}، حُفظت في {on}.",
  "set.none": "لم تُحفظ نسخة بعد: الإعدادان مغلقان.",
  "rec.title": "سجل معاش كل مواطن إماراتي",
  "rec.off": "احتساب المعاش مغلق، فلا يُحتسب شيء. يمكن للموارد البشرية " +
    "أو المدير العام فتحه في إعدادات الرواتب.",
  "rec.ledeOn": "احتساب المعاش مفتوح: يعرض كشف راتب المواطن معاشًا " +
    "محسوبًا كما نفهمه حيث يُعرف الصندوق وتاريخ أول تأمين؛ وإلا يبقى " +
    "«غير محسوب» مع السبب.",
  "rec.asRead": "كما نفهمه من نص القانون نفسه: المرسوم بقانون 57 لسنة " +
    "2023 (المادتان 4 و5)، والقانون 7 لسنة 1999 (المادتان 1 و2)، وصفحات " +
    "الهيئة. لم تتحقق أي جهة من هذه الأرقام.",
  "rec.person": "الشخص",
  "rec.site": "الموقع",
  "rec.emirate": "الإمارة",
  "rec.fund": "الصندوق",
  "rec.cohort": "أول تأمين",
  "rec.cohortFor": "أول تأمين: {name}",
  "rec.status": "الحالة",
  "rec.employee": "حصة الموظف",
  "rec.employer": "يدفع صاحب العمل",
  "rec.gov": "دعم الحكومة",
  "rec.totals": "الصفوف المحسوبة",
  "rec.saved": "حُفظ سجل المعاش.",
  "rec.none": "لا مواطن إماراتي في كشف الرواتب.",
  "co.none": "غير مسجَّل",
  "co.l7": "قبل 31 أكتوبر 2023 (القانون 7، 5%)",
  "co.dl57": "في 31 أكتوبر 2023 أو بعده (المرسوم بقانون 57، 11%)",
  "fund.gpssa": "الهيئة العامة للمعاشات (اتحادي)",
  "fund.adpf": "صندوق أبوظبي للمعاشات",
  "fund.unknown": "غير معروف حتى تُسجَّل الإمارة",
  "st.computed": "محسوب، كما نفهمه",
  "st.notComputed": "غير محسوب",
  "slip.title": "المعاش وخطة ديوز، كما نفهمهما",
  "slip.lede": "أُعدّ هذا الكشف بلا معاش. تُحتسب هذه البنود فوقه؛ ولا " +
    "تتغير أرقام الكشف أعلاه.",
  "slip.employee": "المعاش (حصة الموظف)",
  "slip.netAfter": "صافي الراتب مع المعاش",
  "slip.employer": "مساهمة صاحب العمل في المعاش",
  "slip.gov": "دعم الحكومة",
  "slip.employerNote": "يدفع صاحب العمل بنوده، ولا تُقتطع من الراتب.",
  "slip.dews": "مساهمة صاحب العمل في خطة ديوز",
  "slip.due": "تستحق بحلول {date}.",
  "slip.foot": "يُحتسب المعاش كما نفهم القانون فوق هذا الكشف؛ وقد أُعدّ " +
    "الكشف نفسه بلا معاش.",
  "dews.national": "غير محسوب: يشمل الصندوق الاتحادي المواطنين " +
    "الإماراتيين والخليجيين؛ ولا تنطبق زيادة ديوز إلا فوق حد، ولم نجد " +
    "تاريخ بدئها في صفحة رسمية (قانون التوظيف في المركز، المادة 65(3) " +
    "و66(7)(ج)).",
  "ex.scope": "قواعد المعاش الإماراتي ومركز دبي المالي، كما نفهمها",
  "ex.asRead": "كما نفهمه",
  "ex.from": "سجل الموظف",
  "ex.sumEmployee": "يدفع الموظف {pct} من راتب حساب الاشتراك.",
  "ex.sumNet": "صافي الراتب في الكشف، ناقص حصة الموظف في المعاش.",
  "ex.sumEmployer": "حصة صاحب العمل، ناقص الجزء الذي تتحمله الحكومة.",
  "ex.sumGov": "تتحمل الحكومة جزءًا من حصة صاحب العمل حيث تنطبق " +
    "القاعدة.",
  "ex.sumDews": "يدفع صاحب العمل نسبة من الراتب الأساسي الشهري في خطة " +
    "ديوز، وتستحق بحلول {date}.",
  "step.raw": "الأساسي وبدلات العقد",
  "step.salary": "راتب حساب الاشتراك، ضمن الحدود",
  "step.rate": "النسبة",
  "step.netBefore": "صافي الراتب في الكشف",
  "step.lessEmployee": "ناقص المعاش (حصة الموظف)",
  "step.employerGross": "حصة صاحب العمل قبل الدعم",
  "step.lessGov": "ناقص دعم الحكومة",
  "step.dewsBase": "الراتب الأساسي الشهري لخطة ديوز",
  "step.due": "تستحق بحلول",
  "r.employeeBps": "يدفع الموظف {v} من راتب حساب الاشتراك.",
  "r.employerBps": "حصة صاحب العمل {v} من راتب حساب الاشتراك.",
  "r.govBps": "تتحمل الحكومة {v} من حصة صاحب العمل.",
  "r.govBelow": "ينطبق دعم الحكومة على راتب أقل من {v}.",
  "r.min": "لا يقل راتب حساب الاشتراك عن {v}.",
  "r.max": "لا يزيد راتب حساب الاشتراك على {v}.",
  "r.lastFull": "جزء الشهر الأخير يُحسب شهرًا كاملًا.",
  "r.lastNone": "لا يستحق شيء عن جزء الشهر الأخير.",
  "r.fixing": "يُثبَّت الراتب في يناير، أو في شهر الالتحاق.",
  "r.base": "الراتب هو الأساسي مع بدلات العقد.",
  "r.dewsFirst": "يدفع صاحب العمل {v} من الراتب الأساسي الشهري في " +
    "السنوات الأولى.",
  "r.dewsLater": "ثم {v} عن كل سنة إضافية.",
  "r.dewsYears": "تنطبق النسبة الأولى على {v} سنوات خدمة.",
  "r.dewsFloor": "لا يقل الراتب الأساسي الشهري عن {v} من الراتب.",
  "r.dewsDivisor": "أساسي اليوم هو أساسي السنة مقسومًا على {v}.",
  "r.dewsDue": "يستحق الدفع بحلول اليوم {v} من الشهر التالي.",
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
