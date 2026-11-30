// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The words of the day and overtime policy screens. The shared
 * catalogue is not edited by a module, so the module keeps its own
 * pair of catalogues; the same keys and the same {placeholders} in
 * both (tests/unit/dayrules-text.test.ts). The policy is the client's
 * own; no line says or implies that a rule is a law.
 */
export const DR_EN = {
  // Setup page
  "set.title": "Day and overtime policy",
  "set.lede": "Your company's own rules for the standard day, half " +
    "days, an absent day, overtime, premiums, tolerance and grace.",
  "set.client": "These are the client's rules, set here. They are not " +
    "a statement of any law.",
  "set.day": "The day",
  "set.std": "Standard day (minutes)",
  "set.break": "Unpaid break (minutes)",
  "set.breakRule": "What is taken off for breaks",
  "set.brNone": "Nothing",
  "set.brNoneHelp": "The whole clocked span counts.",
  "set.brFixed": "The unpaid break, once the span is long enough",
  "set.brFixedHelp": "The break above comes off a span that reaches " +
    "the length below.",
  "set.brClocked": "The break the clock recorded",
  "set.brClockedHelp": "Only the minutes a person clocked as a break.",
  "set.breakAfter": "Fixed break applies from a span of (minutes)",
  "set.half": "Half days and absences",
  "set.halfMin": "Half-day minimum (minutes)",
  "set.halfLen": "Half-day length (minutes)",
  "set.halfHelp": "Under the minimum is an absence; up to the length " +
    "is a half day; above it and under the standard day is below the " +
    "standard.",
  "set.absent": "Days of pay for each unjustified absent day",
  "set.absentHelp": "In days, for example 1 or 0.5. Shown on the Days " +
    "from hours page only; it changes no pay run.",
  "set.ot": "Overtime windows",
  "set.otHelp": "The clock window in which overtime counts for each " +
    "kind of day. Overtime outside it is listed but paid as plain " +
    "minutes.",
  "set.win.working": "Working day",
  "set.win.rest": "Rest day",
  "set.win.holiday": "Public holiday",
  "set.winOn": "Overtime counts",
  "set.winFrom": "From",
  "set.winTo": "To",
  "set.prem": "Premiums",
  "set.premOt": "Overtime multiplier (working and rest days)",
  "set.premHoliday": "Overtime multiplier on a public holiday",
  "set.premNight": "Night extra (added, in percent)",
  "set.premHelp": "A multiplier of 1.25 pays a quarter more for that " +
    "minute. The night extra is added to it.",
  "set.nightFrom": "Night starts",
  "set.nightTo": "Night ends",
  "set.tol": "Tolerance and grace",
  "set.tolMin": "Tolerance (minutes)",
  "set.tolHelp": "A shortfall or an overrun up to this is ignored.",
  "set.graceLate": "Grace for arriving late (minutes)",
  "set.graceEarly": "Grace for leaving early (minutes)",
  "set.graceHelp": "Counted as on time against the scheduled shift.",
  "set.save": "Save as a new version",
  "set.saved": "Saved as version {n}.",
  "set.version": "Version {n}, saved on {on}.",
  "set.none": "Version not saved yet: the starting values are shown.",
  "set.history": "Versions",
  "set.histLine": "Version {n}, {on}",
  "set.outside": "The day and overtime policy is set by HR and the " +
    "General manager.",
  "set.readOnly": "You can read this policy but not change it.",
  "set.pFix": "Fix before saving:",
  "set.p.half-order": "The half-day minimum is above the half-day " +
    "length.",
  "set.p.half-below-std": "The half-day length must be under the " +
    "standard day.",
  "set.p.break-too-long": "The break must be shorter than the " +
    "standard day.",
  "set.openDays": "Open Days from hours",
  // Days from hours
  "days.title": "Days from hours",
  "days.lede": "Each working day of a month, classed from the hours " +
    "worked under the client's day policy. Read only: nothing here is " +
    "booked or changes a pay run.",
  "days.outside": "This page shows people's pay and is for HR and the " +
    "General manager.",
  "days.person": "Person",
  "days.month": "Month",
  "days.noData": "No hours are on record for this person and month.",
  "days.loading": "Loading the hours.",
  "days.colDate": "Date",
  "days.colHours": "Worked",
  "days.colClass": "Class",
  "days.colWhy": "How",
  "days.why": "How this day is worked out",
  "days.summary": "Month at a glance",
  "days.cFull": "Full day",
  "days.cHalf": "Half day",
  "days.cBelow": "Below the standard",
  "days.cAbsence": "Absence",
  "days.cOff": "Not a working day",
  "days.cLeave": "On leave",
  "days.count": "{n} day(s)",
  "days.unjust": "Absent days not justified",
  "days.unjustHelp": "Absences with no leave, no record and no " +
    "justification from HR.",
  "days.payDays": "Days of pay",
  "days.payEffect": "Pay effect of these days",
  "days.payNote": "A reading of the policy, not a deduction: no pay " +
    "run is changed by this page.",
  "days.payWhy": "How the pay effect is worked out",
  "days.workedLine": "{worked} of {std}",
  // Try a day
  "try.title": "Try a day",
  "try.lede": "Type a day's clock times and see how the policy treats " +
    "it. Nothing is saved.",
  "try.type": "Kind of day",
  "try.working": "Working day",
  "try.rest": "Rest day",
  "try.holiday": "Public holiday",
  "try.in": "Clocked in",
  "try.out": "Clocked out",
  "try.shiftStart": "Shift starts (for grace)",
  "try.shiftEnd": "Shift ends (for grace)",
  "try.clocked": "Break the clock recorded (minutes)",
  "try.result": "Result",
  "try.class": "Class",
  "try.worked": "Worked",
  "try.regular": "Regular",
  "try.overtime": "Overtime",
  "try.outside": "Overtime outside the window",
  "try.night": "Night",
  "try.holidayMin": "Holiday",
  "try.weighted": "Premium-weighted",
  "try.fill": "Enter both clock times to see a result.",
  "try.draftNote": "Using the values in the form above, saved or not.",
  // Step trace
  "step.span": "Clocked from {from} to {to}.",
  "step.no-clock": "No clock times: the day counts the hours given.",
  "step.grace-in": "Arrived {minutes} min late, inside the grace: " +
    "counted from the shift start.",
  "step.grace-out": "Left {minutes} min early, inside the grace: " +
    "counted to the shift end.",
  "step.break": "Break taken off: {minutes} min (rule: {rule}).",
  "step.worked": "Worked {minutes} min.",
  "step.tolerance": "{minutes} min inside the tolerance: ignored.",
  "step.class": "{worked} min against a standard of {std} min: {cls}.",
  "step.off-day": "A {dayType} day: every worked minute is overtime " +
    "when it falls inside the window.",
  "step.overtime-window": "Overtime window {from} to {to}: {minutes} " +
    "min inside it.",
  "step.overtime": "Overtime {minutes} min at {bps} basis points.",
  "step.outside": "{minutes} min of overtime outside the window, paid " +
    "as plain minutes.",
  "step.night": "Night work {minutes} min, with {bps} basis points " +
    "added.",
  "step.holiday": "Holiday overtime {minutes} min.",
  "step.weights": "Premium-weighted total: {bps} basis-point minutes.",
  // Explain drawer
  "ex.dayTitle": "Day classed from hours",
  "ex.dayWhy": "{date}: {cls}, {worked} min worked against {std} min.",
  "ex.result": "Minutes worked",
  "ex.inClock": "Clock times",
  "ex.inStd": "Standard day",
  "ex.fromClock": "Time record (demo)",
  "ex.fromPolicy": "Day and overtime policy",
  "ex.ruleText": "The client's own rule: classes, windows and " +
    "premiums are those saved in the policy.",
  "ex.ruleLabel": "Client policy",
  "ex.ruleCite": "Day and overtime policy, version {n}",
  "ex.stepRegular": "Regular minutes",
  "ex.stepOvertime": "Overtime minutes counted",
  "ex.stepOutside": "Overtime minutes outside the window",
  "ex.stepTotal": "Minutes worked",
  "ex.notBook": "This screen books nothing and changes no pay run.",
  "ex.notLaw": "It is the client's policy, not a statement of law.",
  "ex.scope": "Client policy",
  "ex.payTitle": "Pay effect of unjustified absent days",
  "ex.payWhy": "{days} days of pay for {n} absent days.",
  "ex.payResult": "Pay effect",
  "ex.payAbsent": "Absent days not justified",
  "ex.payEach": "Days of pay for each",
  "ex.payTotal": "Days of pay",
  "ex.payRate": "Daily rate (basic pay for one day)",
  "ex.payFrom": "Employee record",
  "ex.payCount": "{n} day(s)",
} as const;

export type DrKey = keyof typeof DR_EN;

export const DR_AR: Record<DrKey, string> = {
  "set.title": "سياسة اليوم والعمل الإضافي",
  "set.lede": "قواعد شركتك الخاصة ليوم العمل المعتاد ونصف اليوم " +
    "والغياب والعمل الإضافي والعلاوات والتسامح والمهلة.",
  "set.client": "هذه قواعد العميل تُضبط هنا، وليست بيانا عن أي قانون.",
  "set.day": "اليوم",
  "set.std": "يوم العمل المعتاد (بالدقائق)",
  "set.break": "الاستراحة غير المدفوعة (بالدقائق)",
  "set.breakRule": "ما يُخصم للاستراحات",
  "set.brNone": "لا شيء",
  "set.brNoneHelp": "تُحتسب المدة المسجلة كاملة.",
  "set.brFixed": "الاستراحة غير المدفوعة عندما تطول المدة بما يكفي",
  "set.brFixedHelp": "تُخصم الاستراحة أعلاه من مدة تبلغ الطول أدناه.",
  "set.brClocked": "الاستراحة التي سجلتها الساعة",
  "set.brClockedHelp": "فقط الدقائق التي سجلها الشخص استراحة.",
  "set.breakAfter": "تُطبق الاستراحة الثابتة من مدة (بالدقائق)",
  "set.half": "أنصاف الأيام والغياب",
  "set.halfMin": "الحد الأدنى لنصف اليوم (بالدقائق)",
  "set.halfLen": "طول نصف اليوم (بالدقائق)",
  "set.halfHelp": "ما دون الحد الأدنى غياب، وحتى الطول نصف يوم، وما " +
    "فوقه ودون اليوم المعتاد أقل من المعتاد.",
  "set.absent": "أيام الأجر عن كل يوم غياب غير مبرر",
  "set.absentHelp": "بالأيام، مثل 1 أو 0.5. يظهر في صفحة الأيام من " +
    "الساعات فقط ولا يغير أي دورة رواتب.",
  "set.ot": "نوافذ العمل الإضافي",
  "set.otHelp": "نافذة الساعة التي يُحتسب فيها العمل الإضافي لكل نوع " +
    "يوم. ما خارجها يُعرض لكنه يُدفع دقائق عادية.",
  "set.win.working": "يوم عمل",
  "set.win.rest": "يوم راحة",
  "set.win.holiday": "عطلة رسمية",
  "set.winOn": "يُحتسب العمل الإضافي",
  "set.winFrom": "من",
  "set.winTo": "إلى",
  "set.prem": "العلاوات",
  "set.premOt": "مضاعف العمل الإضافي (أيام العمل والراحة)",
  "set.premHoliday": "مضاعف العمل الإضافي في العطلة الرسمية",
  "set.premNight": "إضافة الليل (تُضاف، بالنسبة المئوية)",
  "set.premHelp": "المضاعف 1.25 يدفع ربعا أكثر عن تلك الدقيقة. وتُضاف " +
    "إليه إضافة الليل.",
  "set.nightFrom": "يبدأ الليل",
  "set.nightTo": "ينتهي الليل",
  "set.tol": "التسامح والمهلة",
  "set.tolMin": "التسامح (بالدقائق)",
  "set.tolHelp": "يُتجاهل النقص أو الزيادة حتى هذا الحد.",
  "set.graceLate": "مهلة الوصول المتأخر (بالدقائق)",
  "set.graceEarly": "مهلة المغادرة المبكرة (بالدقائق)",
  "set.graceHelp": "تُحتسب في الوقت المحدد بالنسبة لوردية الجدول.",
  "set.save": "حفظ كنسخة جديدة",
  "set.saved": "تم الحفظ كنسخة {n}.",
  "set.version": "النسخة {n}، حُفظت في {on}.",
  "set.none": "لم تُحفظ نسخة بعد: تظهر القيم الابتدائية.",
  "set.history": "النسخ",
  "set.histLine": "النسخة {n}، {on}",
  "set.outside": "سياسة اليوم والعمل الإضافي يضبطها الموارد البشرية " +
    "والمدير العام.",
  "set.readOnly": "يمكنك قراءة هذه السياسة دون تغييرها.",
  "set.pFix": "صحح قبل الحفظ:",
  "set.p.half-order": "الحد الأدنى لنصف اليوم أعلى من طول نصف اليوم.",
  "set.p.half-below-std": "يجب أن يكون طول نصف اليوم دون اليوم المعتاد.",
  "set.p.break-too-long": "يجب أن تكون الاستراحة أقصر من اليوم المعتاد.",
  "set.openDays": "افتح الأيام من الساعات",
  "days.title": "الأيام من الساعات",
  "days.lede": "كل يوم عمل في الشهر مصنفا من الساعات المنجزة وفق " +
    "سياسة اليوم لدى العميل. للقراءة فقط: لا يُسجل هنا شيء ولا تتغير " +
    "دورة رواتب.",
  "days.outside": "هذه الصفحة تعرض أجور الأشخاص وهي للموارد البشرية " +
    "والمدير العام.",
  "days.person": "الشخص",
  "days.month": "الشهر",
  "days.noData": "لا توجد ساعات مسجلة لهذا الشخص وهذا الشهر.",
  "days.loading": "جار تحميل الساعات.",
  "days.colDate": "التاريخ",
  "days.colHours": "المنجز",
  "days.colClass": "التصنيف",
  "days.colWhy": "كيف",
  "days.why": "كيف حُسب هذا اليوم",
  "days.summary": "الشهر في لمحة",
  "days.cFull": "يوم كامل",
  "days.cHalf": "نصف يوم",
  "days.cBelow": "أقل من المعتاد",
  "days.cAbsence": "غياب",
  "days.cOff": "ليس يوم عمل",
  "days.cLeave": "في إجازة",
  "days.count": "{n} يوم/أيام",
  "days.unjust": "أيام غياب غير مبررة",
  "days.unjustHelp": "غياب بلا إجازة ولا سجل ولا تبرير من الموارد " +
    "البشرية.",
  "days.payDays": "أيام الأجر",
  "days.payEffect": "أثر هذه الأيام على الأجر",
  "days.payNote": "قراءة للسياسة وليست خصما: لا تتغير أي دورة رواتب " +
    "بهذه الصفحة.",
  "days.payWhy": "كيف يُحسب أثر الأجر",
  "days.workedLine": "{worked} من {std}",
  "try.title": "جرّب يوما",
  "try.lede": "اكتب أوقات الساعة ليوم وانظر كيف تعامله السياسة. لا " +
    "يُحفظ شيء.",
  "try.type": "نوع اليوم",
  "try.working": "يوم عمل",
  "try.rest": "يوم راحة",
  "try.holiday": "عطلة رسمية",
  "try.in": "وقت الدخول",
  "try.out": "وقت الخروج",
  "try.shiftStart": "بداية الوردية (للمهلة)",
  "try.shiftEnd": "نهاية الوردية (للمهلة)",
  "try.clocked": "الاستراحة المسجلة في الساعة (بالدقائق)",
  "try.result": "النتيجة",
  "try.class": "التصنيف",
  "try.worked": "المنجز",
  "try.regular": "العادي",
  "try.overtime": "العمل الإضافي",
  "try.outside": "إضافي خارج النافذة",
  "try.night": "الليل",
  "try.holidayMin": "العطلة",
  "try.weighted": "الموزون بالعلاوات",
  "try.fill": "أدخل وقتي الدخول والخروج لترى النتيجة.",
  "try.draftNote": "تُستخدم القيم الموجودة في النموذج أعلاه، محفوظة أو " +
    "لا.",
  "step.span": "سُجل من {from} إلى {to}.",
  "step.no-clock": "لا أوقات ساعة: يُحتسب اليوم بالساعات المعطاة.",
  "step.grace-in": "وصل متأخرا {minutes} دقيقة ضمن المهلة: يُحتسب من " +
    "بداية الوردية.",
  "step.grace-out": "غادر مبكرا {minutes} دقيقة ضمن المهلة: يُحتسب إلى " +
    "نهاية الوردية.",
  "step.break": "خُصمت الاستراحة: {minutes} دقيقة (القاعدة: {rule}).",
  "step.worked": "المنجز {minutes} دقيقة.",
  "step.tolerance": "{minutes} دقيقة ضمن التسامح: تُتجاهل.",
  "step.class": "{worked} دقيقة مقابل يوم معتاد من {std} دقيقة: {cls}.",
  "step.off-day": "يوم {dayType}: كل دقيقة منجزة إضافية متى وقعت داخل " +
    "النافذة.",
  "step.overtime-window": "نافذة العمل الإضافي من {from} إلى {to}: " +
    "{minutes} دقيقة داخلها.",
  "step.overtime": "عمل إضافي {minutes} دقيقة بمعدل {bps} نقطة أساس.",
  "step.outside": "{minutes} دقيقة إضافية خارج النافذة تُدفع دقائق " +
    "عادية.",
  "step.night": "عمل ليلي {minutes} دقيقة مع إضافة {bps} نقطة أساس.",
  "step.holiday": "عمل إضافي في العطلة {minutes} دقيقة.",
  "step.weights": "المجموع الموزون بالعلاوات: {bps} دقيقة نقطة أساس.",
  "ex.dayTitle": "يوم مصنف من الساعات",
  "ex.dayWhy": "{date}: {cls}، المنجز {worked} دقيقة مقابل {std} دقيقة.",
  "ex.result": "الدقائق المنجزة",
  "ex.inClock": "أوقات الساعة",
  "ex.inStd": "يوم العمل المعتاد",
  "ex.fromClock": "سجل الوقت (تجريبي)",
  "ex.fromPolicy": "سياسة اليوم والعمل الإضافي",
  "ex.ruleText": "قاعدة العميل نفسه: التصنيفات والنوافذ والعلاوات هي " +
    "المحفوظة في السياسة.",
  "ex.ruleLabel": "سياسة العميل",
  "ex.ruleCite": "سياسة اليوم والعمل الإضافي، النسخة {n}",
  "ex.stepRegular": "الدقائق العادية",
  "ex.stepOvertime": "دقائق العمل الإضافي المحتسبة",
  "ex.stepOutside": "دقائق إضافية خارج النافذة",
  "ex.stepTotal": "الدقائق المنجزة",
  "ex.notBook": "هذه الشاشة لا تسجل شيئا ولا تغير أي دورة رواتب.",
  "ex.notLaw": "هي سياسة العميل وليست بيانا عن القانون.",
  "ex.scope": "سياسة العميل",
  "ex.payTitle": "أثر أيام الغياب غير المبررة على الأجر",
  "ex.payWhy": "{days} أيام أجر عن {n} أيام غياب.",
  "ex.payResult": "الأثر على الأجر",
  "ex.payAbsent": "أيام غياب غير مبررة",
  "ex.payEach": "أيام الأجر لكل يوم",
  "ex.payTotal": "أيام الأجر",
  "ex.payRate": "الأجر اليومي (الأساسي ليوم واحد)",
  "ex.payFrom": "سجل الموظف",
  "ex.payCount": "{n} يوم/أيام",
};

/** `{name}` placeholders filled; an unknown one stays visible. */
export function drText(lang: "en" | "ar", key: DrKey,
  vars?: Record<string, string | number>): string {
  const raw = (lang === "ar" ? DR_AR : DR_EN)[key];
  return vars === undefined ? raw : raw.replace(/\{(\w+)\}/g,
    (all, n: string) => vars[n] === undefined ? all : String(vars[n]));
}

export type DrT = (key: DrKey, vars?: Record<string, string | number>) =>
  string;

/** The module's words in the reader's language. */
export function useDr(): DrT {
  const { lang } = useLocale();
  return useCallback((key, vars) => drText(lang, key, vars), [lang]);
}
