// NEEDS NATIVE REVIEW: the Arabic text is authored by Claude.
import type { Lang } from "../i18n/types";

/**
 * The words of the temp-staffing module, in its own folder so no shared
 * catalogue is edited. Same keys and the same {placeholders} in both
 * languages (tests/unit/tempstaff-strings.test.ts holds the proof).
 * Never the word 'approved': sign off, decline.
 */
export const EN = {
  title: "Temp staffing",
  lede: "Temps from licensed agencies: who is scheduled, the hours, and " +
    "a check of each agency's invoice. Temps are not employees.",
  outside: "Temp staffing is not for this seat.",
  outsideTab: "This page is not for this seat.",
  noPayHere: "Rates, hours and totals are not shown to this seat.",
  tab_agencies: "Agencies", tab_workers: "Temps",
  tab_schedule: "Schedule", tab_sheets: "Timesheets",
  tab_invoices: "Invoice check",
  rule: "A temp can be scheduled only against an agency whose licence " +
    "check is recorded here and has not passed its review date. The " +
    "check itself is yours: this page keeps the licence number you wrote " +
    "down and the day you checked it. It checks nothing and says " +
    "nothing about any authority.",
  noAgency: "No agency is registered yet.",
  addAgency: "Register an agency", addAgencyHint: "Leave the check date " +
    "empty to register now and record the check later. Nobody can be " +
    "scheduled until it is recorded.",
  agencyName: "Agency name", licenceNo: "Licence number (as you wrote it)",
  checkedOn: "Licence checked on", checkedBy: "Checked by",
  reviewOn: "Check again by", status: "Status",
  notRecorded: "Not recorded",
  recordCheck: "Record a check", saveCheck: "Save the check",
  suspend: "Suspend", reinstate: "Reinstate",
  stActive: "Active", stSuspended: "Suspended", stNotActive: "Not active",
  canSchedule: "Can be scheduled",
  "why_no-check": "No check recorded",
  "why_review-passed": "Review date has passed",
  why_suspended: "Suspended",
  toastAgency: "Agency registered.", toastChecked: "Check recorded.",
  toastSuspended: "Agency suspended.", toastReinstated: "Agency reinstated.",
  agency: "Agency", trade: "Trade", rate: "Hourly rate agreed",
  rateAgreed: "Hourly rate agreed with the agency (AED)",
  newRate: "New hourly rate (AED)", changeRate: "Change the rate",
  markNotActive: "Mark not active", markActive: "Mark active",
  workerName: "Name of the temp", addWorker: "Add a temp",
  noWorker: "No temp is added yet.", choose: "Choose",
  notEmployees: "Temps are not employees: they never enter payroll, " +
    "the payslips or the head count.",
  toastWorker: "Temp added.", toastRate: "Rate changed.",
  prevWeek: "Previous week", nextWeek: "Next week",
  weekOf: "Week of {date}", copyLast: "Copy last week",
  toastCopied: "Last week copied where it can be.",
  tempsN: "Temps: {n}", nobodyThisDay: "Nobody is scheduled.",
  lift: "Lift", scheduleOne: "Schedule a temp", day: "Day", site: "Site",
  temp: "Temp", noneUsable: "No temp can be scheduled on this day: the " +
    "agency check must be recorded and not past its review date.",
  onlyChecked: "Only temps of agencies with a current check are listed.",
  toastScheduled: "Temp scheduled.",
  week: "Week", enterHours: "Enter hours", start: "Start", end: "End",
  breakMin: "Break (minutes)", overnight: "(past midnight)",
  hoursN: "{h} h", breakN: "break {n} min", saveHours: "Save the hours",
  prob_empty: "Enter at least one day.", prob_none: "",
  "prob_bad-date": "A date is not valid.",
  "prob_outside-week": "A day is outside the week.",
  prob_duplicate: "A day appears twice.",
  "prob_bad-time": "A time is not valid.",
  "prob_bad-break": "A break is longer than the shift.",
  noSheet: "No timesheet for this week yet.",
  noOneToEnter: "Nobody is scheduled this week at your site.",
  stWaiting: "Waiting for a sign-off", stSigned: "Signed off",
  stDeclined: "Declined", declinedBecause: "Declined:",
  signOff: "Sign off", decline: "Decline", reopen: "Take back the sign-off",
  declineReason: "Reason for declining",
  declineTitle: "Decline these hours",
  declineSubmit: "Decline the hours",
  lockedByInvoice: "Locked: the invoice check for this period is marked " +
    "ready for payables.",
  toastEntered: "Hours saved for sign-off.", toastSigned: "Signed off.",
  toastDeclined: "Declined. The manager can enter the hours again.",
  toastReopened: "Sign-off taken back.",
  invoiceRule: "Expected invoice = hours signed off x the hourly rate " +
    "agreed, per timesheet, rounded to the fil. Write down the agency's " +
    "total and the difference is shown. Ready for payables is a plain " +
    "record: nothing is posted.",
  fromWeek: "From week", toWeek: "To week", hoursSigned: "Hours signed off",
  expected: "Expected invoice", invoiceTotal: "Agency invoice total",
  invoiceNo: "Agency invoice number", difference: "Difference",
  recordTotal: "Record the invoice total",
  waitingSheets: "{n} timesheets of this period wait for a sign-off. The " +
    "check cannot be handed over until they are decided.",
  declinedSheets: "{n} declined timesheets are not counted.",
  noSignedHours: "No hours are signed off in this period.",
  differenceNote: "Why the invoice differs (required)",
  markReady: "Mark ready for payables",
  readyHint: "Records that this check is ready for the payables team. " +
    "Nothing is posted and no bill is made.",
  readyForPayables: "Ready for payables",
  readyNote: "Marked ready on {date}.", takeBack: "Take back",
  toastTotal: "Invoice total recorded.", toastReady: "Marked ready.",
  toastTakenBack: "Taken back.",
  explScope: "Your own agreement with the agency",
  explOwn: "Your agreement with the agency", explTotal: "Total",
  explFromSchedule: "Temp schedule", explFromManager: "Entered by the manager",
  explFromAgency: "Agency invoice", explFromSheets: "Signed-off timesheets",
  explDayTitle: "Temps on the day",
  explDaySummary: "{n} are scheduled on this day across the sites you can " +
    "see.",
  explDayRule: "One temp placed on one day at one site counts once.",
  explSheetTitle: "Hours on a timesheet",
  explSheetSummary: "The hours the manager entered come to {h}.",
  explSheetRule: "A day is the end less the start (past midnight when the " +
    "end is earlier), less the break.",
  explExpectedTitle: "Expected invoice",
  explExpectedSummary: "Each signed-off timesheet at the rate frozen when " +
    "it was signed off, added up.",
  explExpectedRule: "Minutes x hourly rate / 60, rounded half up to the " +
    "fil, per timesheet.",
  explNotComputed: "Anything the agency charges outside the agreed hourly " +
    "rate is not in this figure.",
  explDiffTitle: "Difference to the agency invoice",
  explDiffSummary: "The agency's total less the expected invoice. Above 0 " +
    "the agency asks for more than the signed hours come to.",
  explDiffRule: "Agency total less expected invoice.",
  itemLabel: "Temp timesheet", itemTitle: "Timesheet {ref} for {name}",
  itemWhat: "{h} h entered for the week of {date}.",
  itemWhyOpen: "Hours wait for a sign-off or a decline.",
  itemSince: "Last step", itemHowRead: "Read the hours the manager entered.",
  itemHowDecide: "Sign off, or decline with a reason.",
  itemFix: "Sign off or decline", itemOpen: "Open the timesheets",
  ev_entered: "Hours entered", ev_signed: "Signed off",
  ev_declined: "Declined", ev_reopened: "Sign-off taken back",
  taskTitle: "Temp timesheet {ref} waits for a sign-off",
  taskDetail: "Read the hours, then sign off or decline.",
  noteDeclined: "Timesheet {ref} was declined",
  noteDeclinedBody: "Enter the hours again for HR to sign off.",
} as const;

export type Key = keyof typeof EN;

export const AR: Record<Key, string> = {
  title: "العمالة المؤقتة",
  lede: "عمال مؤقتون من وكالات مرخصة: من هو مجدول، والساعات، وفحص " +
    "فاتورة كل وكالة. العمال المؤقتون ليسوا موظفين.",
  outside: "العمالة المؤقتة ليست لهذا المقعد.",
  outsideTab: "هذه الصفحة ليست لهذا المقعد.",
  noPayHere: "لا تُعرض الأجور والساعات والمجاميع لهذا المقعد.",
  tab_agencies: "الوكالات", tab_workers: "العمال المؤقتون",
  tab_schedule: "الجدول", tab_sheets: "سجلات الساعات",
  tab_invoices: "فحص الفاتورة",
  rule: "لا يُجدول عامل مؤقت إلا لدى وكالة سُجّل فحص رخصتها هنا ولم يمضِ " +
    "تاريخ مراجعتها. الفحص نفسه من مسؤوليتكم: تحتفظ هذه الصفحة برقم " +
    "الرخصة الذي دوّنتموه وتاريخ فحصكم له. هي لا تفحص شيئاً ولا تقول " +
    "شيئاً عن أي جهة.",
  noAgency: "لم تُسجَّل أي وكالة بعد.",
  addAgency: "تسجيل وكالة", addAgencyHint: "اترك تاريخ الفحص فارغاً " +
    "لتسجيل الوكالة الآن وتدوين الفحص لاحقاً. لا يمكن جدولة أحد قبل " +
    "تدوينه.",
  agencyName: "اسم الوكالة", licenceNo: "رقم الرخصة (كما دوّنتموه)",
  checkedOn: "تاريخ فحص الرخصة", checkedBy: "تم الفحص بواسطة",
  reviewOn: "أعيدوا الفحص قبل", status: "الحالة",
  notRecorded: "غير مدوّن",
  recordCheck: "تدوين فحص", saveCheck: "حفظ الفحص",
  suspend: "إيقاف", reinstate: "إعادة التفعيل",
  stActive: "نشطة", stSuspended: "موقوفة", stNotActive: "غير نشط",
  canSchedule: "يمكن الجدولة",
  "why_no-check": "لا يوجد فحص مدوّن",
  "why_review-passed": "مضى تاريخ المراجعة",
  why_suspended: "موقوفة",
  toastAgency: "سُجّلت الوكالة.", toastChecked: "دُوّن الفحص.",
  toastSuspended: "أُوقفت الوكالة.", toastReinstated: "أُعيد تفعيل الوكالة.",
  agency: "الوكالة", trade: "المهنة", rate: "الأجر بالساعة المتفق عليه",
  rateAgreed: "الأجر بالساعة المتفق عليه مع الوكالة (درهم)",
  newRate: "الأجر الجديد بالساعة (درهم)", changeRate: "تغيير الأجر",
  markNotActive: "وضع علامة غير نشط", markActive: "وضع علامة نشط",
  workerName: "اسم العامل المؤقت", addWorker: "إضافة عامل مؤقت",
  noWorker: "لم يُضف أي عامل مؤقت بعد.", choose: "اختر",
  notEmployees: "العمال المؤقتون ليسوا موظفين: لا يدخلون كشف الرواتب ولا " +
    "قسائم الراتب ولا عدد الموظفين.",
  toastWorker: "أُضيف العامل المؤقت.", toastRate: "تغيّر الأجر.",
  prevWeek: "الأسبوع السابق", nextWeek: "الأسبوع التالي",
  weekOf: "أسبوع {date}", copyLast: "نسخ الأسبوع الماضي",
  toastCopied: "نُسخ الأسبوع الماضي حيثما أمكن.",
  tempsN: "العمال المؤقتون: {n}", nobodyThisDay: "لا أحد مجدول.",
  lift: "رفع", scheduleOne: "جدولة عامل مؤقت", day: "اليوم", site: "الموقع",
  temp: "العامل المؤقت", noneUsable: "لا يمكن جدولة أي عامل مؤقت في هذا " +
    "اليوم: يجب أن يكون فحص الوكالة مدوّناً ولم يمضِ تاريخ مراجعته.",
  onlyChecked: "تُعرض فقط العمال المؤقتون لوكالات فحصها ساري.",
  toastScheduled: "جُدول العامل المؤقت.",
  week: "الأسبوع", enterHours: "إدخال الساعات", start: "البداية",
  end: "النهاية", breakMin: "الاستراحة (دقائق)",
  overnight: "(بعد منتصف الليل)", hoursN: "{h} س",
  breakN: "استراحة {n} د", saveHours: "حفظ الساعات",
  prob_empty: "أدخل يوماً واحداً على الأقل.", prob_none: "",
  "prob_bad-date": "تاريخ غير صالح.",
  "prob_outside-week": "يوم خارج الأسبوع.",
  prob_duplicate: "يوم مكرر.",
  "prob_bad-time": "وقت غير صالح.",
  "prob_bad-break": "الاستراحة أطول من الوردية.",
  noSheet: "لا يوجد سجل ساعات لهذا الأسبوع بعد.",
  noOneToEnter: "لا أحد مجدول هذا الأسبوع في موقعكم.",
  stWaiting: "بانتظار التوقيع", stSigned: "تم التوقيع",
  stDeclined: "مرفوض", declinedBecause: "مرفوض:",
  signOff: "توقيع", decline: "رفض", reopen: "سحب التوقيع",
  declineReason: "سبب الرفض",
  declineTitle: "رفض هذه الساعات",
  declineSubmit: "ارفض الساعات",
  lockedByInvoice: "مقفل: فحص الفاتورة لهذه الفترة مدوّن كجاهز للمدفوعات.",
  toastEntered: "حُفظت الساعات للتوقيع.", toastSigned: "تم التوقيع.",
  toastDeclined: "تم الرفض. يمكن للمدير إدخال الساعات من جديد.",
  toastReopened: "سُحب التوقيع.",
  invoiceRule: "الفاتورة المتوقعة = الساعات الموقّعة × الأجر بالساعة " +
    "المتفق عليه، لكل سجل ساعات، مقرّبة إلى الفلس. دوّن إجمالي الوكالة " +
    "فيظهر الفرق. جاهز للمدفوعات مجرد تدوين: لا يُرحَّل شيء.",
  fromWeek: "من أسبوع", toWeek: "إلى أسبوع",
  hoursSigned: "الساعات الموقّعة", expected: "الفاتورة المتوقعة",
  invoiceTotal: "إجمالي فاتورة الوكالة",
  invoiceNo: "رقم فاتورة الوكالة", difference: "الفرق",
  recordTotal: "تدوين إجمالي الفاتورة",
  waitingSheets: "{n} من سجلات الساعات في هذه الفترة بانتظار التوقيع. لا " +
    "يمكن التسليم قبل البتّ فيها.",
  declinedSheets: "{n} من سجلات الساعات المرفوضة لا تُحتسب.",
  noSignedHours: "لا ساعات موقّعة في هذه الفترة.",
  differenceNote: "سبب اختلاف الفاتورة (مطلوب)",
  markReady: "تدوين الجاهزية للمدفوعات",
  readyHint: "يدوّن أن هذا الفحص جاهز لفريق المدفوعات. لا يُرحَّل شيء " +
    "ولا تُنشأ فاتورة مورد.",
  readyForPayables: "جاهز للمدفوعات",
  readyNote: "دُوّنت الجاهزية بتاريخ {date}.", takeBack: "سحب",
  toastTotal: "دُوّن إجمالي الفاتورة.", toastReady: "دُوّنت الجاهزية.",
  toastTakenBack: "تم السحب.",
  explScope: "اتفاقكم الخاص مع الوكالة",
  explOwn: "اتفاقكم مع الوكالة", explTotal: "المجموع",
  explFromSchedule: "جدول العمال المؤقتين",
  explFromManager: "أدخله المدير", explFromAgency: "فاتورة الوكالة",
  explFromSheets: "سجلات الساعات الموقّعة",
  explDayTitle: "العمال المؤقتون في اليوم",
  explDaySummary: "{n} مجدولون في هذا اليوم عبر المواقع التي يمكنك رؤيتها.",
  explDayRule: "عامل مؤقت واحد في يوم واحد وموقع واحد يُحتسب مرة واحدة.",
  explSheetTitle: "الساعات في سجل",
  explSheetSummary: "الساعات التي أدخلها المدير تبلغ {h}.",
  explSheetRule: "اليوم هو النهاية ناقص البداية (بعد منتصف الليل إذا كانت " +
    "النهاية أبكر)، ناقص الاستراحة.",
  explExpectedTitle: "الفاتورة المتوقعة",
  explExpectedSummary: "كل سجل ساعات موقّع بالأجر المثبّت عند توقيعه، " +
    "مجموعة معاً.",
  explExpectedRule: "الدقائق × الأجر بالساعة ÷ 60، مقرّبة إلى أقرب فلس، " +
    "لكل سجل.",
  explNotComputed: "أي مبلغ تفرضه الوكالة خارج الأجر بالساعة المتفق عليه " +
    "ليس في هذا الرقم.",
  explDiffTitle: "الفرق عن فاتورة الوكالة",
  explDiffSummary: "إجمالي الوكالة ناقص الفاتورة المتوقعة. فوق صفر " +
    "تطلب الوكالة أكثر مما تبلغه الساعات الموقّعة.",
  explDiffRule: "إجمالي الوكالة ناقص الفاتورة المتوقعة.",
  itemLabel: "سجل ساعات عامل مؤقت", itemTitle: "سجل الساعات {ref} لـ {name}",
  itemWhat: "أُدخلت {h} س لأسبوع {date}.",
  itemWhyOpen: "الساعات بانتظار التوقيع أو الرفض.",
  itemSince: "آخر خطوة", itemHowRead: "اقرأ الساعات التي أدخلها المدير.",
  itemHowDecide: "وقّع، أو ارفض مع ذكر السبب.",
  itemFix: "التوقيع أو الرفض", itemOpen: "فتح سجلات الساعات",
  ev_entered: "أُدخلت الساعات", ev_signed: "تم التوقيع",
  ev_declined: "تم الرفض", ev_reopened: "سُحب التوقيع",
  taskTitle: "سجل ساعات العامل المؤقت {ref} بانتظار التوقيع",
  taskDetail: "اقرأ الساعات ثم وقّع أو ارفض.",
  noteDeclined: "رُفض سجل الساعات {ref}",
  noteDeclinedBody: "أدخل الساعات من جديد ليوقّعها قسم الموارد البشرية.",
};

export type Vars = Record<string, string | number>;
export type Tx = (key: Key, vars?: Vars) => string;

export function makeTx(lang: Lang): Tx {
  const table: Record<Key, string> = lang === "ar" ? AR : EN;
  return (key, vars = {}) => (table[key] ?? key).replace(/\{(\w+)\}/g,
    (all, name: string) => {
      const v = vars[name];
      return v === undefined ? all : String(v);
    });
}
