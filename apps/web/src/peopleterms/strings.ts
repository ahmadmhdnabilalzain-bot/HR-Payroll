// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude.
import { useLocale } from "../i18n/LocaleProvider";

/**
 * Every word of this module, in both languages, with the same
 * placeholders. Kept here so the folder can be removed cleanly.
 */
type Pair = { en: string; ar: string };
const p = (en: string, ar: string): Pair => ({ en, ar });

export const WORDS = {
  title: p("Terms, pay terms and categories",
    "الشروط وشروط الأجر والفئات"),
  lede: p("The company's payroll policy defaults, each person's terms in " +
    "force, and the employee categories. A change is a new version with " +
    "its own date; none is edited in place.",
  "القيم الافتراضية لسياسة الرواتب وشروط كل شخص السارية وفئات " +
    "الموظفين. كل تغيير نسخة جديدة بتاريخها ولا يُعدَّل شيء في مكانه."),
  outside: p("This page is not open to your role.",
    "هذه الصفحة غير متاحة لدورك."),
  notFound: p("This person is not here, or you may not open them.",
    "هذا الشخص غير موجود أو لا يمكنك فتحه."),
  navPeople: p("People and terms", "الأشخاص والشروط"),
  navCategories: p("Categories", "الفئات"),
  navReport: p("Category report", "تقرير الفئات"),
  navPolicy: p("Payroll policy", "سياسة الرواتب"),
  explain: p("Explain", "اشرح"),
  close: p("Close", "إغلاق"),
  none: p("None", "لا شيء"),
  yes: p("Yes", "نعم"),
  no: p("No", "لا"),
  /* policy */
  policyTitle: p("Payroll policy defaults", "القيم الافتراضية لسياسة الرواتب"),
  policyIn: p("In force on {date}", "السارية في {date}"),
  ovMin: p("Overtime below this many minutes is not paid",
    "العمل الإضافي دون هذا العدد من الدقائق لا يُدفع"),
  ovRound: p("Overtime is rounded to a multiple of (minutes)",
    "يُقرَّب العمل الإضافي إلى مضاعف (دقائق)"),
  ovMode: p("Rounding", "التقريب"),
  down: p("Down", "للأسفل"),
  nearest: p("Nearest", "الأقرب"),
  up: p("Up", "للأعلى"),
  cap: p("Most one typed one-off may be", "أقصى مبلغ لدفعة لمرة واحدة"),
  capNone: p("No cap set", "لا سقف محدد"),
  capInput: p("One-off cap in AED (blank for none)",
    "سقف الدفعة لمرة واحدة بالدرهم (فارغ للا سقف)"),
  deduct: p("Days of pay one unjustified absence day costs",
    "أيام الأجر التي يكلفها يوم غياب غير مبرر"),
  accounts: p("Payment accounts must be", "حسابات الدفع يجب أن تكون"),
  accUae: p("UAE accounts", "حسابات في الإمارات"),
  accAny: p("Any country", "أي بلد"),
  inPaySettings: p("Set in Pay settings", "يُحدَّد في إعدادات الرواتب"),
  payAccount: p("Payment account policy", "سياسة حساب الدفع"),
  cutoff: p("Cut-off day", "يوم الإقفال"),
  cutoffNone: p("No day set", "لا يوم محدد"),
  openPaySettings: p("Open Pay settings", "افتح إعدادات الرواتب"),
  effectiveOn: p("In force from", "ساري من"),
  savePolicy: p("Save as a new version", "احفظ كنسخة جديدة"),
  policySaved: p("Payroll policy saved as a new version.",
    "حُفظت سياسة الرواتب كنسخة جديدة."),
  policyHistory: p("Versions of the policy", "نسخ السياسة"),
  policyVersion: p("Version {n}: from {date}, saved {saved} by {name}",
    "النسخة {n}: من {date}، حُفظت في {saved} بواسطة {name}"),
  policyNoVersion: p("Not saved yet: these are the starting values.",
    "لا نسخة محفوظة بعد: هذه هي القيم الابتدائية."),
  policyExplainTitle: p("Where these values come from",
    "مصدر هذه القيم"),
  policyExplainBase: p("No version was saved, so the starting values " +
    "apply. They change nothing in the arithmetic.",
  "لم تُحفظ نسخة، لذا تسري القيم الابتدائية. ولا تغيّر شيئًا في الحساب."),
  policyExplainVer: p("Version {n}, in force from {date}, saved on " +
    "{saved} by {name}.",
  "النسخة {n}، سارية من {date}، حُفظت في {saved} بواسطة {name}."),
  errOvMin: p("Overtime minimum: a whole number from 0 to 240.",
    "حد العمل الإضافي: عدد صحيح من 0 إلى 240."),
  errOvRound: p("Rounding step: a whole number from 1 to 60.",
    "خطوة التقريب: عدد صحيح من 1 إلى 60."),
  errCap: p("The cap is an amount with two decimals, such as 500.00.",
    "السقف مبلغ بخانتين عشريتين مثل 500.00."),
  errDeduct: p("Days of pay: a whole number from 1 to 5.",
    "أيام الأجر: عدد صحيح من 1 إلى 5."),
  errEffective: p("Give a real date, not earlier than the last version.",
    "أدخل تاريخًا صحيحًا لا يسبق آخر نسخة."),
  /* people list */
  peopleTitle: p("People and their terms", "الأشخاص وشروطهم"),
  peopleLede: p("The terms and pay terms in force today, the category, " +
    "and any change waiting for the General manager.",
  "الشروط وشروط الأجر السارية اليوم والفئة وأي تغيير ينتظر المدير العام."),
  search: p("Find a person", "ابحث عن شخص"),
  allCats: p("All categories", "كل الفئات"),
  filterCat: p("Category", "الفئة"),
  contingent: p("Contingent", "عمالة طارئة"),
  waiting: p("Waiting for sign-off", "بانتظار الموافقة"),
  noCat: p("Not in a category yet", "ليس في فئة بعد"),
  probUntil: p("Probation to {date}", "فترة التجربة حتى {date}"),
  noProb: p("Without probation", "بدون فترة تجربة"),
  hoursDay: p("{n} h a day", "{n} ساعات يوميًا"),
  shift: p("Shift worker", "عامل بنظام المناوبات"),
  notShift: p("Not a shift worker", "ليس بنظام المناوبات"),
  noRows: p("No one matches.", "لا أحد يطابق."),
  /* person */
  personTitle: p("Terms: {name}", "الشروط: {name}"),
  myTitle: p("My terms", "شروطي"),
  personLede: p("Employment terms and pay terms in force, and every " +
    "version kept. A change is proposed by HR and signed off by the " +
    "General manager before it is in force.",
  "شروط التوظيف وشروط الأجر السارية وكل نسخة محفوظة. يقترح التغيير " +
    "الموارد البشرية ويوافق عليه المدير العام قبل أن يسري."),
  mineLede: p("Your terms in force and their history. You read them " +
    "here; HR proposes any change.",
  "شروطك السارية وسجلها. تقرؤها هنا والموارد البشرية تقترح أي تغيير."),
  asOfDate: p("Terms in force on", "الشروط السارية في"),
  version0: p("On the file", "في الملف"),
  versionN: p("Version {n}", "النسخة {n}"),
  fProbMonths: p("Probation (months)", "فترة التجربة (أشهر)"),
  fProbEnd: p("Probation ends", "تنتهي التجربة"),
  fNotice: p("Contract notice (days)", "مدة الإشعار (أيام)"),
  fHours: p("Normal hours in a day", "ساعات اليوم العادية"),
  fShift: p("Shift worker", "عامل بنظام المناوبات"),
  fCategory: p("Category", "الفئة"),
  explainTerms: p("Explain these terms", "اشرح هذه الشروط"),
  explainTitle: p("Why these terms are in force",
    "لماذا تسري هذه الشروط"),
  exFile: p("No change was signed off by this date, so the file's own " +
    "values and the company's starting values apply.",
  "لم يُوافَق على أي تغيير حتى هذا التاريخ، لذا تسري قيم الملف " +
    "والقيم الابتدائية للشركة."),
  exVersion: p("Version {n}, in force from {date}.",
    "النسخة {n}، سارية من {date}."),
  exProposed: p("Proposed by {name} on {date}.",
    "اقترحها {name} في {date}."),
  exSigned: p("Signed off by {name} on {date}.",
    "وافق عليها {name} في {date}."),
  exWhy: p("Reason given: {reason}", "السبب المذكور: {reason}"),
  history: p("Versions", "النسخ"),
  histLine: p("{status}: from {date}, proposed {proposed} by {name}",
    "{status}: من {date}، اقتُرحت في {proposed} بواسطة {name}"),
  stProposed: p("Waiting for sign-off", "بانتظار الموافقة"),
  stSigned: p("Signed off", "تمت الموافقة"),
  stDeclined: p("Declined", "مرفوضة"),
  stTaken: p("Taken back", "مسحوبة"),
  decidedBy: p("{status} by {name} on {date}",
    "{status} بواسطة {name} في {date}"),
  proposeTitle: p("Propose a change", "اقترح تغييرًا"),
  proposeLede: p("The change is in force only after the General manager " +
    "signs it off, and from the date you give.",
  "لا يسري التغيير إلا بعد موافقة المدير العام ومن التاريخ الذي تحدده."),
  reason: p("Reason for the change", "سبب التغيير"),
  propose: p("Send for sign-off", "أرسل للموافقة"),
  proposed: p("The change was sent to the General manager.",
    "أُرسل التغيير إلى المدير العام."),
  takeBack: p("Take back", "اسحب"),
  tookBack: p("The change was taken back.", "سُحب التغيير."),
  signOff: p("Sign off", "وافق"),
  decline: p("Decline", "ارفض"),
  signedToast: p("Signed off. The new terms are in force from their date.",
    "تمت الموافقة. تسري الشروط الجديدة من تاريخها."),
  declinedToast: p("Declined. The terms stay as they were.",
    "رُفض التغيير. تبقى الشروط كما كانت."),
  errHours: p("Hours: a whole number from 1 to 24.",
    "الساعات: عدد صحيح من 1 إلى 24."),
  errMonths: p("Probation months: a whole number from 0 to 24.",
    "أشهر التجربة: عدد صحيح من 0 إلى 24."),
  errNotice: p("Notice days: a whole number from 1 to 365.",
    "أيام الإشعار: عدد صحيح من 1 إلى 365."),
  errProbEnd: p("Probation end: a real date, or leave it blank.",
    "نهاية التجربة: تاريخ صحيح أو اتركه فارغًا."),
  errBackdated: p("The date is earlier than a version already in force.",
    "التاريخ يسبق نسخة سارية بالفعل."),
  errReason: p("Write the reason for the change.", "اكتب سبب التغيير."),
  errOpen: p("A change for this person is already waiting.",
    "هناك تغيير لهذا الشخص بانتظار الموافقة."),
  errSame: p("Nothing differs from the terms in force.",
    "لا فرق عن الشروط السارية."),
  companyPolicy: p("Company policy defaults in force",
    "القيم الافتراضية للسياسة السارية"),
  openCats: p("Open categories", "افتح الفئات"),
  /* categories */
  catsTitle: p("Employee categories", "فئات الموظفين"),
  catsLede: p("The company's list. Each flag is the client's own policy; " +
    "the starting values are only a place to begin.",
  "قائمة الشركة. كل علامة هي سياسة العميل نفسه والقيم الابتدائية " +
    "مجرد بداية."),
  fHead: p("Counts in the headcount reports shown here",
    "تُحتسب في تقارير العدد المعروضة هنا"),
  fLeave: p("Receives leave", "يحصل على إجازة"),
  fGrat: p("Receives gratuity accrual, per client policy",
    "يستحق مكافأة نهاية خدمة حسب سياسة العميل"),
  fPaid: p("Paid through this payroll", "يُدفع عبر هذه الرواتب"),
  fContingent: p("Contingent: agency or contractor",
    "عمالة طارئة: وكالة أو مقاول"),
  nameEn: p("Name in English", "الاسم بالإنجليزية"),
  nameAr: p("Name in Arabic", "الاسم بالعربية"),
  addCat: p("Add a category", "أضف فئة"),
  saveCats: p("Save as a new version", "احفظ كنسخة جديدة"),
  catsSaved: p("Categories saved as a new version.",
    "حُفظت الفئات كنسخة جديدة."),
  newCat: p("New category", "فئة جديدة"),
  catsKeep: p("A category is never removed: people may be placed in it.",
    "لا تُحذف فئة أبدًا: قد يكون فيها أشخاص."),
  catsVersion: p("Version {n} saved on {date} by {name}",
    "النسخة {n} حُفظت في {date} بواسطة {name}"),
  errCats: p("Every category needs a name in both languages, at most " +
    "twelve in all.", "لكل فئة اسم بالعربية والإنجليزية وبحد أقصى اثنتا عشرة."),
  /* assignment */
  assignTitle: p("Category", "الفئة"),
  assign: p("Place in this category", "ضع في هذه الفئة"),
  assignFrom: p("From", "من"),
  assigned: p("The category was recorded.", "سُجلت الفئة."),
  undoCat: p("Take back the last category", "اسحب آخر فئة"),
  undoneCat: p("The last category was taken back.", "سُحبت آخر فئة."),
  catLine: p("{cat}: from {date}, recorded {on} by {name}{state}",
    "{cat}: من {date}، سُجلت في {on} بواسطة {name}{state}"),
  takenSuffix: p(" (taken back)", " (مسحوبة)"),
  noAssign: p("Category changes are listed here as they are recorded.",
    "تُدرج هنا تغييرات الفئة حين تُسجّل."),
  /* report */
  reportTitle: p("Employees by category", "الموظفون حسب الفئة"),
  reportLede: p("Counts of people on the roster today. The figures are " +
    "of these pages only; no other headcount moves.",
  "أعداد الأشخاص في القائمة اليوم. الأرقام لهذه الصفحات فقط ولا يتغير أي " +
    "عدد آخر."),
  rCount: p("{n} people", "{n} شخصًا"),
  rUnassigned: p("Category not set yet", "الفئة غير محددة بعد"),
  rCounted: p("Counted in the headcount reports shown here: {n} of {total}",
    "المحتسبون في تقارير العدد المعروضة هنا: {n} من {total}"),
  rExplainTitle: p("How the counts are made", "كيف تُحسب الأعداد"),
  rExplain: p("Each person on the roster is counted once, in the category " +
    "recorded for them and in force today. A person with none is listed " +
    "as having no category yet. A category counts toward the line above " +
    "only if its flag says so.",
  "يُحسب كل شخص في القائمة مرة واحدة في الفئة المسجلة له والسارية " +
    "اليوم. من لا فئة له يُدرج كبلا فئة. وتُحتسب الفئة في السطر أعلاه فقط " +
    "إذا كانت علامتها كذلك."),
  drillTitle: p("People in: {cat}", "الأشخاص في: {cat}"),
  back: p("Back", "رجوع"),
  /* feeds */
  taskSign: p("Sign off the terms change for {name}",
    "وافق على تغيير شروط {name}"),
  taskSignDetail: p("HR proposed new terms. They are in force only after " +
    "you sign them off.",
  "اقترحت الموارد البشرية شروطًا جديدة ولا تسري إلا بعد موافقتك."),
  noteSigned: p("Terms change signed off: {name}",
    "تمت الموافقة على تغيير شروط {name}"),
  noteDeclined: p("Terms change declined: {name}",
    "رُفض تغيير شروط {name}"),
  noteBody: p("Open the person's terms to read the decision.",
    "افتح شروط الشخص لقراءة القرار."),
  /* areas */
  areaTerms: p("Terms and categories", "الشروط والفئات"),
} as const;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;
export type Lang = "en" | "ar";

export function word(lang: Lang, key: WordKey, vars: Vars = {}): string {
  return WORDS[key][lang].replace(/\{(\w+)\}/g, (all, n: string) => {
    const v = vars[n];
    return v === undefined ? all : String(v);
  });
}

export function useW(): { lang: Lang;
  w: (key: WordKey, vars?: Vars) => string } {
  const { lang } = useLocale();
  return { lang, w: (key, vars) => word(lang, key, vars) };
}
