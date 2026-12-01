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
  "jr.title": "Pension journal",
  "jr.lede": "A manual journal for this run's pension, as we read it: " +
    "the employer share goes to employer social security, and the " +
    "employee and employer shares go to social security payable. It " +
    "waits for a second person to sign off in Journals. The pay run and " +
    "its file do not change.",
  "jr.button": "Prepare pension journal",
  "jr.done": "Pension journal prepared for {period}. It waits for a " +
    "second person to sign off in Journals.",
  "jr.waiting": "Waiting for a second person to sign off in Journals.",
  "jr.signed": "Signed off and posted in the ledger.",
  "jr.declined": "Declined: nothing was posted.",
  "jr.already": "Already prepared for {period}: one pension journal a " +
    "month.",
  "jr.nothing": "Nothing to book: no pension is computed for this run.",
  "jr.off": "Compute pension is off, so there is no pension journal.",
  "jr.onlyHr": "Only HR can prepare the pension journal.",
  "jr.refused": "Not prepared: {why}.",
  "jr.col.account": "Account",
  "jr.col.debit": "Debit",
  "jr.col.credit": "Credit",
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
  "dews.unconfirmed": "Not computed: a DEWS rule value this figure uses " +
    "is not confirmed on an official DIFC page.",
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
  "gcc.title": "GCC nationals: home-country scheme",
  "gcc.lede": "A GCC national stays in the home country's scheme, and " +
    "the employer pays that scheme's share up to the UAE national " +
    "rate. The home country is what HR records here, otherwise the " +
    "person's nationality. These lines sit beside the run: its own " +
    "figures do not change.",
  "gcc.off": "Compute pension is off, so nothing is computed. HR or " +
    "the general manager can turn it on in Pay settings.",
  "gcc.none": "No GCC national on this payroll run. The worked " +
    "example below shows how the rules read.",
  "gcc.asRead": "As we read it, from the GPSSA's GCC nationals page " +
    "and Cabinet Resolution 64 of 2024 (Art 2). No authority has " +
    "checked these figures.",
  "gcc.person": "Person",
  "gcc.site": "Site",
  "gcc.home": "Home country",
  "gcc.homeFor": "Home country: {name}",
  "gcc.homeNone": "Not recorded",
  "gcc.status": "Status",
  "gcc.employee": "Employee share",
  "gcc.employer": "Employer pays",
  "gcc.totals": "Computed rows",
  "gcc.due": "Due by {date}.",
  "gcc.exTitle": "Worked example, not a person on your payroll",
  "gcc.exLede": "Choose a home country and a monthly wage to see how " +
    "the rules read. The basic is taken as the whole wage, with no " +
    "allowances, in the run's month.",
  "gcc.exCountry": "Worked example: home country",
  "gcc.exWage": "Worked example: monthly wage (AED)",
  "gcc.exCountryLabel": "Home country",
  "gcc.exWageLabel": "Monthly wage (AED)",
  "gcc.exSubject": "Worked example",
  "gcc.exPick": "Choose a home country to see the result.",
  "gcc.exBad": "Enter a monthly wage above zero.",
  "gcc.stays": "What stays Not computed, and why",
  "gcc.staysLede": "Checked for each home country with a sample " +
    "wage and no allowances.",
  "gcc.staysOk": "Computed, as we read it.",
  "gcc.sources": "Sources, as we read it",
  "slip.gccEmployee": "GCC home scheme (employee share)",
  "slip.gccEmployer": "GCC home scheme (employer contribution)",
  "ex.gccEmployee": "The employee pays {pct} of the contribution " +
    "salary: the home scheme's own share, plus any part of the home " +
    "employer share above the UAE cap.",
  "ex.gccEmployer": "The employer pays {pct} of the contribution " +
    "salary: the lesser of the home employer share and the UAE cap.",
  "ex.gccScope": "GCC home-scheme rules, as we read them",
  "ex.gccFrom": "Employee record",
  "step.gccWage": "Basic and allowances",
  "r.gccEmployer": "The home scheme's employer share is {v} of the " +
    "contribution salary.",
  "r.gccEmployee": "The home scheme's employee share is {v} of the " +
    "contribution salary.",
  "r.gccExtra": "The employee bears {v} above the UAE cap.",
  "r.gccCap": "The UAE caps the employer's share at {v}; the " +
    "employee bears the difference.",
  "r.gccBasis": "The contribution salary is the home scheme's base: " +
    "{v}.",
  "r.gccFrom": "This home-scheme row applies from {v}.",
  "r.gccDue": "Payment is due by day {v} of the next month.",
  "gb.total": "the total wage",
  "gb.fixed": "basic plus fixed allowance",
  "gb.housing": "basic plus housing allowance plus any commission",
  "gb.kw": "all allowances, within a Kuwaiti dinar ceiling",
  "gb.qa": "basic plus social and housing allowance, within a " +
    "Qatari riyal ceiling",
  "rate.title": "GPSSA rate table, with sources",
  "rate.lede": "Each value the pension calculation uses, with its " +
    "article, the date it takes effect and the date we last read it on " +
    "an official page. A row marked Needs confirmation could not be " +
    "re-read today: its value is unchanged and is used as we read it.",
  "rate.col.value": "Value",
  "rate.col.source": "Source",
  "rate.col.status": "Status",
  "rate.status.confirmed": "Confirmed",
  "rate.status.open": "Needs confirmation",
  "rate.lastRead": "last read {on}",
  "rate.effective": "in force {on}",
  "rate.notUsed": "reference only, not used in a calculation",
  "rate.open": "{n} rows need confirmation before the figures are relied on.",
  "rate.val.window": "1st to 15th of the next month",
  "rate.val.late": "0.1% a day on overdue contributions",
  "rate.val.fixing": "January salary, or the joining month",
  "rate.val.base": "basic plus regular allowances, as GPSSA states",
  "rate.row.dl57Employee": "Decree-Law 57: employee share",
  "rate.row.dl57Employer": "Decree-Law 57: employer share",
  "rate.row.dl57Support": "Decree-Law 57: government support, private sector",
  "rate.row.dl57SupportBelow": "Decree-Law 57: support applies below",
  "rate.row.dl57Min": "Decree-Law 57: minimum contribution salary",
  "rate.row.dl57Max": "Decree-Law 57: maximum contribution salary",
  "rate.row.l7Employee": "Law 7/1999: employee share",
  "rate.row.l7Employer": "Law 7/1999: employer share",
  "rate.row.l7Min": "Law 7/1999: minimum contribution salary",
  "rate.row.l7Max": "Law 7/1999: maximum contribution salary",
  "rate.row.fixing": "Contribution salary fixed for the year",
  "rate.row.window": "Contributions paid",
  "rate.row.late": "Late payment",
  "rate.row.base": "Contribution salary: what it includes",
};

export type WordKey = keyof typeof EN;
export type Vars = Record<string, string | number>;
export type Say = (k: WordKey, v?: Vars) => string;

// NEEDS NATIVE REVIEW: the Arabic block below (authored by Claude).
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
  // NEEDS NATIVE REVIEW
  "jr.title": "قيد المعاش",
  "jr.lede": "قيد يدوي لمعاش هذه الدورة، كما نقرؤه: تذهب حصة صاحب " +
    "العمل إلى اشتراكات التأمينات الاجتماعية لصاحب العمل، وتذهب حصتا " +
    "الموظف وصاحب العمل إلى اشتراكات التأمينات المستحقة. ينتظر توقيع " +
    "شخص ثانٍ في اليوميات. لا تتغير دورة الرواتب وملفها.",
  "jr.button": "إعداد قيد المعاش",
  "jr.done": "أُعدّ قيد المعاش لشهر {period}. ينتظر توقيع شخص ثانٍ في " +
    "اليوميات.",
  "jr.waiting": "ينتظر توقيع شخص ثانٍ في اليوميات.",
  "jr.signed": "وُقّع ورُحّل في الدفاتر.",
  "jr.declined": "رُفض: لم يُرحَّل شيء.",
  "jr.already": "أُعدّ قيد لشهر {period} من قبل: قيد معاش واحد في الشهر.",
  "jr.nothing": "لا شيء لتسجيله: لا يُحسب معاش لهذه الدورة.",
  "jr.off": "حساب المعاش متوقف، فلا يوجد قيد معاش.",
  "jr.onlyHr": "الموارد البشرية وحدها تعدّ قيد المعاش.",
  "jr.refused": "لم يُعدّ: {why}.",
  "jr.col.account": "الحساب",
  "jr.col.debit": "مدين",
  "jr.col.credit": "دائن",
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
  "dews.unconfirmed": "غير محسوب: قيمة قاعدة في ديوز لهذا الرقم لم تُتحقق " +
    "منها في صفحة رسمية لمركز دبي المالي العالمي.",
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
  "gcc.title": "المواطنون الخليجيون: نظام بلدهم الأصلي",
  "gcc.lede": "يبقى المواطن الخليجي في نظام بلده الأصلي، ويدفع صاحب " +
    "العمل حصة ذلك النظام حتى نسبة المواطن الإماراتي. البلد الأصلي هو " +
    "ما تسجله الموارد البشرية هنا، وإلا جنسية الشخص. هذه البنود بجانب " +
    "الكشف ولا تغيّر أرقامه.",
  "gcc.off": "احتساب المعاش مغلق، فلا يُحتسب شيء. يمكن للموارد " +
    "البشرية أو المدير العام فتحه في إعدادات الرواتب.",
  "gcc.none": "لا مواطن خليجي في كشف الرواتب هذا. يوضح المثال أدناه " +
    "كيف نفهم القواعد.",
  "gcc.asRead": "كما نفهمه من صفحة الهيئة للمواطنين الخليجيين وقرار " +
    "مجلس الوزراء 64 لسنة 2024 (المادة 2). لم تتحقق أي جهة من هذه " +
    "الأرقام.",
  "gcc.person": "الشخص",
  "gcc.site": "الموقع",
  "gcc.home": "البلد الأصلي",
  "gcc.homeFor": "البلد الأصلي: {name}",
  "gcc.homeNone": "غير مسجَّل",
  "gcc.status": "الحالة",
  "gcc.employee": "حصة الموظف",
  "gcc.employer": "يدفع صاحب العمل",
  "gcc.totals": "الصفوف المحسوبة",
  "gcc.due": "تستحق بحلول {date}.",
  "gcc.exTitle": "مثال توضيحي، وليس شخصًا في كشف رواتبك",
  "gcc.exLede": "اختر بلدًا أصليًا وراتبًا شهريًا لترى كيف نفهم " +
    "القواعد. يُعدّ الأساسي كل الراتب بلا بدلات، في شهر الكشف.",
  "gcc.exCountry": "مثال توضيحي: البلد الأصلي",
  "gcc.exWage": "مثال توضيحي: الراتب الشهري (درهم)",
  "gcc.exCountryLabel": "البلد الأصلي",
  "gcc.exWageLabel": "الراتب الشهري (درهم)",
  "gcc.exSubject": "مثال توضيحي",
  "gcc.exPick": "اختر بلدًا أصليًا لترى النتيجة.",
  "gcc.exBad": "أدخل راتبًا شهريًا أكبر من صفر.",
  "gcc.stays": "ما يبقى «غير محسوب» ولماذا",
  "gcc.staysLede": "فُحص لكل بلد أصلي براتب نموذجي بلا بدلات.",
  "gcc.staysOk": "محسوب، كما نفهمه.",
  "gcc.sources": "المصادر، كما نفهمها",
  "slip.gccEmployee": "نظام البلد الخليجي (حصة الموظف)",
  "slip.gccEmployer": "نظام البلد الخليجي (مساهمة صاحب العمل)",
  "ex.gccEmployee": "يدفع الموظف {pct} من راتب حساب الاشتراك: حصته في " +
    "نظام بلده، مع أي جزء من حصة صاحب العمل الأصلية يزيد على سقف " +
    "الإمارات.",
  "ex.gccEmployer": "يدفع صاحب العمل {pct} من راتب حساب الاشتراك: الأقل " +
    "بين حصته في نظام البلد الأصلي وسقف الإمارات.",
  "ex.gccScope": "قواعد أنظمة دول الخليج الأصلية، كما نفهمها",
  "ex.gccFrom": "سجل الموظف",
  "step.gccWage": "الأساسي والبدلات",
  "r.gccEmployer": "حصة صاحب العمل في النظام الأصلي {v} من راتب حساب " +
    "الاشتراك.",
  "r.gccEmployee": "حصة الموظف في النظام الأصلي {v} من راتب حساب " +
    "الاشتراك.",
  "r.gccExtra": "يتحمل الموظف {v} فوق سقف الإمارات.",
  "r.gccCap": "تحدد الإمارات حصة صاحب العمل بـ {v}؛ ويتحمل الموظف " +
    "الفرق.",
  "r.gccBasis": "راتب حساب الاشتراك هو أساس النظام الأصلي: {v}.",
  "r.gccFrom": "يسري هذا الصف من النظام الأصلي من {v}.",
  "r.gccDue": "يستحق الدفع بحلول اليوم {v} من الشهر التالي.",
  "gb.total": "إجمالي الراتب",
  "gb.fixed": "الأساسي مع البدل الثابت",
  "gb.housing": "الأساسي مع بدل السكن وأي عمولة",
  "gb.kw": "كل البدلات، ضمن سقف بالدينار الكويتي",
  "gb.qa": "الأساسي مع البدل الاجتماعي وبدل السكن، ضمن سقف بالريال " +
    "القطري",
  "rate.title": "جدول نسب الهيئة مع مصادرها",
  "rate.lede": "كل قيمة يستخدمها احتساب المعاش، مع مادتها وتاريخ سريانها " +
    "وتاريخ آخر قراءة لها في صفحة رسمية. السطر الذي يحمل «يحتاج تأكيدًا» " +
    "لم نتمكن من قراءته اليوم: قيمته دون تغيير وتُستخدم كما نقرؤها.",
  "rate.col.value": "القيمة",
  "rate.col.source": "المصدر",
  "rate.col.status": "الحالة",
  "rate.status.confirmed": "مؤكد",
  "rate.status.open": "يحتاج تأكيدًا",
  "rate.lastRead": "آخر قراءة {on}",
  "rate.effective": "ساري من {on}",
  "rate.notUsed": "للمرجعية فقط، لا تدخل في أي احتساب",
  "rate.open": "{n} سطور تحتاج تأكيدًا قبل الاستناد إلى الأرقام.",
  "rate.val.window": "من الأول إلى الخامس عشر من الشهر التالي",
  "rate.val.late": "0.1% عن كل يوم على الاشتراكات المتأخرة",
  "rate.val.fixing": "راتب شهر يناير، أو شهر الالتحاق",
  "rate.val.base": "الأساسي مع البدلات المنتظمة، كما تذكر الهيئة",
  "rate.row.dl57Employee": "المرسوم بقانون 57: حصة الموظف",
  "rate.row.dl57Employer": "المرسوم بقانون 57: حصة صاحب العمل",
  "rate.row.dl57Support": "المرسوم بقانون 57: دعم الحكومة، القطاع الخاص",
  "rate.row.dl57SupportBelow": "المرسوم بقانون 57: الدعم ينطبق دون",
  "rate.row.dl57Min": "المرسوم بقانون 57: الحد الأدنى لراتب الاشتراك",
  "rate.row.dl57Max": "المرسوم بقانون 57: الحد الأقصى لراتب الاشتراك",
  "rate.row.l7Employee": "القانون 7 لسنة 1999: حصة الموظف",
  "rate.row.l7Employer": "القانون 7 لسنة 1999: حصة صاحب العمل",
  "rate.row.l7Min": "القانون 7 لسنة 1999: الحد الأدنى لراتب الاشتراك",
  "rate.row.l7Max": "القانون 7 لسنة 1999: الحد الأقصى لراتب الاشتراك",
  "rate.row.fixing": "تثبيت راتب الاشتراك للسنة",
  "rate.row.window": "سداد الاشتراكات",
  "rate.row.late": "السداد المتأخر",
  "rate.row.base": "راتب الاشتراك: ما يشمله",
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
