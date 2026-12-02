// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude, not
// yet confirmed by a native speaker.
import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";

/** One string in both languages; `{name}` marks a placeholder. */
interface Pair { en: string; ar: string }
const p = (en: string, ar: string): Pair => ({ en, ar });

export const WORDS = {
  // Pages and headings
  mineTitle: p("My air ticket", "تذكرة السفر الخاصة بي"),
  mineLede: p("Your ticket allowance, what you have claimed and what is " +
    "left. The allowance comes from your contract or company policy.",
  "مخصص تذكرة السفر لديك وما طالبت به وما تبقى. يأتي المخصص من عقدك أو " +
    "من سياسة الشركة."),
  personTitle: p("Air ticket: {name}", "تذكرة السفر: {name}"),
  regTitle: p("Air ticket register", "سجل تذاكر السفر"),
  regLede: p("The allowance, claims and balance of each person you may " +
    "see.", "المخصص والمطالبات والرصيد لكل شخص يمكنك الاطلاع عليه."),
  queueTitle: p("Air ticket claims", "مطالبات تذاكر السفر"),
  queueLede: p("Claims against the allowance. Each goes to the manager, " +
    "then HR, then finance, then it is booked.",
  "مطالبات على المخصص. تذهب كل مطالبة إلى المدير ثم الموارد البشرية ثم " +
    "المالية، ثم تُحجز."),
  setTitle: p("Air ticket entitlements", "استحقاقات تذاكر السفر"),
  setLede: p("Switch the allowance on, set the company default for each " +
    "grade and give one person their own terms. A saved version is never " +
    "edited: a change is a new version.",
  "فعّل المخصص، وحدّد الافتراضي للشركة لكل درجة، وامنح شخصاً شروطه " +
    "الخاصة. لا تُعدَّل النسخة المحفوظة: التغيير نسخة جديدة."),
  // Wall and states
  offTitle: p("Air ticket allowances are switched off",
    "مخصصات تذاكر السفر متوقفة"),
  offBody: p("Nothing is accrued or claimed while this is off.",
    "لا يُحتسب ولا يُطالَب بشيء ما دامت متوقفة."),
  offHr: p("HR can switch it on in Setup.",
    "يمكن للموارد البشرية تفعيلها من الإعداد."),
  goSetup: p("Open Setup", "افتح الإعداد"),
  outside: p("This page is not open to your role.",
    "هذه الصفحة غير متاحة لدورك."),
  notCovered: p("The air ticket shows here once an entitlement is set",
    "تظهر تذكرة السفر هنا متى حُدّد الاستحقاق"),
  notCoveredWhy: p("Air tickets follow the terms set on the person's " +
    "position.",
    "تتبع تذاكر السفر الشروط المحددة على منصب الشخص."),
  notCoveredS1: p("HR sets the entitlement on the person's position.",
    "تحدد الموارد البشرية الاستحقاق على منصب الشخص."),
  notCoveredS2: p("What is available to claim is worked out from it.",
    "يُحسب منه ما هو متاح للمطالبة."),
  notCoveredS3: p("Claims and what they hold are listed here.",
    "تُدرج هنا المطالبات وما تحجزه."),
  // Figures
  available: p("Available to claim", "المتاح للمطالبة"),
  accrued: p("Accrued so far", "المتراكم حتى الآن"),
  claimed: p("Booked", "المحجوز"),
  pending: p("Held by open claims", "المحجوز لمطالبات مفتوحة"),
  forfeited: p("Lapsed (client policy)", "المنتهي (سياسة العميل)"),
  cashInLieu: p("Cash in lieu (client policy)",
    "بدل نقدي (سياسة العميل)"),
  nextDue: p("Next ticket due", "موعد التذكرة التالية"),
  explainThis: p("How this is worked out", "كيف حُسب هذا"),
  // Terms
  every: p("Every (months)", "كل (أشهر)"),
  cabin: p("Class", "الدرجة"),
  economy: p("Economy", "اقتصادية"),
  business: p("Business", "رجال الأعمال"),
  route: p("Route or destination", "الوجهة أو المسار"),
  allowance: p("Allowance per cycle (AED)", "المخصص لكل دورة (درهم)"),
  covered: p("Who is covered", "المشمولون"),
  self: p("Employee", "الموظف"),
  spouse: p("Spouse", "الزوج أو الزوجة"),
  children: p("Children", "الأبناء"),
  forfeit: p("Lapse after (months, client policy, blank: never)",
    "ينتهي بعد (أشهر، سياسة العميل، فارغ: أبداً)"),
  cash: p("Allow cash in lieu (client policy)",
    "السماح ببدل نقدي (سياسة العميل)"),
  coveredLine: p("Employee {self}, spouse {spouse}, children {n}",
    "الموظف {self}، الزوج أو الزوجة {spouse}، الأبناء {n}"),
  yes: p("yes", "نعم"),
  no: p("no", "لا"),
  source: p("Terms from", "مصدر الشروط"),
  srcPerson: p("this person's own entitlement",
    "استحقاق هذا الشخص"),
  srcGrade: p("the company default for grade {grade}",
    "الافتراضي للشركة للدرجة {grade}"),
  start: p("Accrual starts on", "يبدأ التراكم في"),
  policyNote: p("Lapsing and cash in lieu are the client's own policy, " +
    "not a legal rule. They apply only when set here.",
  "انتهاء الصلاحية والبدل النقدي سياسة العميل نفسه وليسا قاعدة قانونية. " +
    "يُطبَّقان فقط إذا ضُبطا هنا."),
  // Setup
  enabled: p("Switch the air ticket allowance on",
    "تفعيل مخصص تذاكر السفر"),
  enabledHelp: p("On. When switched off no page shows a figure.",
    "مفعّل. عند إيقافه لا تعرض أي صفحة رقماً."),
  bands: p("Company default by grade", "الافتراضي للشركة حسب الدرجة"),
  bandsLede: p("A person gets the band with the highest grade at or " +
    "below theirs. UAE nationals are covered only by their own " +
    "entitlement.", "يحصل الشخص على الفئة ذات أعلى درجة لا تتجاوز " +
    "درجته. المواطنون الإماراتيون يشملهم استحقاقهم الخاص فقط."),
  fromGrade: p("From grade", "من الدرجة"),
  addBand: p("Add a band", "أضف فئة"),
  removeBand: p("Remove band {n}", "احذف الفئة {n}"),
  band: p("Band {n}", "الفئة {n}"),
  save: p("Save a new version", "احفظ نسخة جديدة"),
  saved: p("Saved as version {n}.", "حُفظت كنسخة {n}."),
  noVersion: p("Version not saved yet.", "لم تُحفظ أي نسخة بعد."),
  version: p("Version {n}, saved on {on}.", "النسخة {n}، حُفظت في {on}."),
  personSet: p("One person's own terms", "شروط شخص بعينه"),
  personSetLede: p("Use this where a contract differs from the default.",
    "استخدمه حيث يختلف العقد عن الافتراضي."),
  person: p("Person", "الشخص"),
  savePerson: p("Save this person's terms", "احفظ شروط هذا الشخص"),
  savedPerson: p("Saved for {name}, version {n}.",
    "حُفظت لـ {name}، النسخة {n}."),
  badTerms: p("Check the allowance, months and route.",
    "تحقق من المخصص والأشهر والمسار."),
  // Claims
  claimTitle: p("Claim a ticket", "طالب بتذكرة"),
  claimDate: p("Travel date", "تاريخ السفر"),
  claimRoute: p("Route", "المسار"),
  claimAmount: p("Amount (AED)", "المبلغ (درهم)"),
  claimFile: p("Receipt file name", "اسم ملف الإيصال"),
  claimLink: p("Link to my ticket request", "اربطها بطلب التذكرة"),
  claimNoLink: p("No request", "بدون طلب"),
  claimSend: p("Send the claim", "أرسل المطالبة"),
  claimSent: p("Claim sent to your manager.",
    "أُرسلت المطالبة إلى مديرك."),
  claimOver: p("The amount is more than what is available.",
    "المبلغ أكبر من المتاح."),
  claimBad: p("Enter a date, a route and an amount above zero.",
    "أدخل تاريخاً ومساراً ومبلغاً أكبر من صفر."),
  myClaims: p("Claims", "المطالبات"),
  noClaims: p("No claims yet.", "لا توجد مطالبات بعد."),
  colWho: p("Person", "الشخص"),
  colDate: p("Travel date", "تاريخ السفر"),
  colRoute: p("Route", "المسار"),
  colAmount: p("Amount", "المبلغ"),
  colState: p("Where it is", "أين وصلت"),
  colAct: p("Next step", "الخطوة التالية"),
  colBalance: p("Available", "المتاح"),
  colNext: p("Next due", "الموعد التالي"),
  colRequest: p("Request", "الطلب"),
  signOff: p("Sign off", "وقّع"),
  decline: p("Decline", "ارفض"),
  declineTitle: p("Decline this air ticket claim",
    "رفض مطالبة تذكرة الطيران هذه"),
  declineSubmit: p("Decline the claim", "ارفض المطالبة"),
  book: p("Book", "احجز"),
  sWaitingManager: p("Waiting for the manager",
    "بانتظار المدير"),
  sWaitingHr: p("Waiting for HR", "بانتظار الموارد البشرية"),
  sWaitingFinance: p("Waiting for finance", "بانتظار المالية"),
  sReady: p("Ready to book", "جاهزة للحجز"),
  sBooked: p("Booked", "تم الحجز"),
  sDeclined: p("Declined", "مرفوضة"),
  toAct: p("For me", "لي"),
  all: p("All", "الكل"),
  nothingToDo: p("Claims appear here once a request is made",
    "تظهر المطالبات هنا حين يُقدَّم أول طلب"),
  nothingWhy: p("A claim is a request to use the air ticket allowance. " +
    "It goes to the manager, then HR, then finance, then it is booked.",
  "المطالبة طلب لاستعمال مخصص تذكرة السفر. تنتقل إلى المدير ثم الموارد " +
    "البشرية ثم المالية ثم تُحجز."),
  nothingS1: p("A person asks to use their allowance.",
    "يطلب الشخص استعمال مخصصه."),
  nothingS2: p("Each step signs it off or declines it, in turn.",
    "تقبله كل خطوة أو ترفضه بالتتابع."),
  nothingS3: p("Once signed off, it shows here ready to book.",
    "وحين يُوقَّع يظهر هنا جاهزاً للحجز."),
  nothingWay: p("Back to Home", "العودة إلى الرئيسية"),
  openPerson: p("Open", "افتح"),
  noPeople: p("Nobody to show.", "لا أحد للعرض."),
  linkNote: p("Linked request {id}", "الطلب المرتبط {id}"),
  // Explain drawer
  exSubject: p("{name}, air ticket allowance",
    "{name}، مخصص تذكرة السفر"),
  exAccrTitle: p("Air ticket allowance accrued",
    "مخصص تذكرة السفر المتراكم"),
  exAvailTitle: p("Air ticket allowance available",
    "مخصص تذكرة السفر المتاح"),
  exAccrSummary: p("{months} whole months at 1/{every} of the " +
    "allowance a month.",
  "{months} أشهر كاملة بواقع 1/{every} من المخصص شهرياً."),
  exAvailSummary: p("What has accrued, less what lapsed, was booked or " +
    "is held by an open claim.",
  "ما تراكم مطروحاً منه ما انتهى أو حُجز أو تحتجزه مطالبة مفتوحة."),
  exAllowance: p("Allowance per cycle", "المخصص لكل دورة"),
  exCycle: p("Cycle length", "طول الدورة"),
  exMonthsIn: p("Whole months since the start", "الأشهر الكاملة منذ البدء"),
  exStart: p("Accrual start", "بداية التراكم"),
  exFromContract: p("Contract or company policy as entered",
    "العقد أو سياسة الشركة كما أُدخلت"),
  exFromRecord: p("Employee record", "سجل الموظف"),
  exFromClaims: p("Air ticket claims", "مطالبات تذاكر السفر"),
  exMonths: p("{n} months", "{n} أشهر"),
  exStepAccr: p("Allowance x months / cycle length",
    "المخصص × الأشهر ÷ طول الدورة"),
  exStepAccrued: p("Accrued", "المتراكم"),
  exStepLapsed: p("Lapsed under the client's policy",
    "المنتهي بموجب سياسة العميل"),
  exStepBooked: p("Booked claims", "المطالبات المحجوزة"),
  exStepHeld: p("Open claims holding the balance",
    "مطالبات مفتوحة تحجز الرصيد"),
  exStepAvail: p("Available to claim", "المتاح للمطالبة"),
  exRuleAccr: p("The allowance builds up evenly, month by month, from " +
    "the start. Each month is a whole calendar month. Fils are rounded " +
    "down.", "يتراكم المخصص بالتساوي شهراً بعد شهر من البداية. كل شهر " +
    "شهر تقويمي كامل. تُقرَّب الفلوس إلى الأسفل."),
  exRuleLapse: p("Accrual older than {n} months and not used has lapsed. " +
    "This is the client's own policy, not a legal rule.",
  "المتراكم الأقدم من {n} أشهر وغير المستخدم انتهى. هذه سياسة العميل " +
    "نفسه وليست قاعدة قانونية."),
  exOur: p("Our own working, as we apply it", "حسابنا الخاص كما نطبقه"),
  exClient: p("Client policy, not law", "سياسة العميل وليست قانوناً"),
  exScope: p("Fictional demo data", "بيانات تجريبية خيالية"),
  exNotCash: p("Cash in lieu is not worked out unless it is set.",
    "لا يُحسب البدل النقدي ما لم يُضبط."),
  exNotLaw: p("No legal entitlement is computed: the allowance is the " +
    "contract's or the client's.",
  "لا يُحسب أي استحقاق قانوني: المخصص هو ما في العقد أو سياسة العميل."),
} satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type WVars = Record<string, string | number>;
export type W = (k: WordKey, v?: WVars) => string;

export const wFor = (lang: Lang): W => (k, v = {}) =>
  WORDS[k][lang === "ar" ? "ar" : "en"].replace(/\{(\w+)\}/g, (all, n:
  string) => v[n] === undefined ? all : String(v[n]));

export function useW(): W {
  return wFor(useLocale().lang);
}
