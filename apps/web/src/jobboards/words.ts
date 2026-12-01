// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";
import type { JbFail } from "./connectors";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

const DEMO_RULE: Pair = { en: "Refuses a posting a reader could not act on: " +
  "no title, no summary, no duties, no closing date, or a closing date " +
  "that has already passed.",
ar: "يرفض إعلاناً لا يستطيع القارئ التصرف بناءً عليه: بلا مسمى، أو بلا " +
  "ملخص، أو بلا مهام، أو بلا تاريخ إغلاق، أو بتاريخ إغلاق مضى." };

/** The four Demo connectors: names exact, each says it is a Demo. */
export const CONN = {
  "pro-network": {
    name: { en: "Professional network (Demo connector)",
      ar: "شبكة مهنية (موصل تجريبي)" },
    kind: { en: "A simulated professional network for office and " +
      "specialist roles.",
    ar: "شبكة مهنية محاكاة للوظائف المكتبية والمتخصصة." },
    rule: DEMO_RULE,
  },
  "gulf-one": {
    name: { en: "Gulf job board one (Demo connector)",
      ar: "لوحة وظائف الخليج الأولى (موصل تجريبي)" },
    kind: { en: "A simulated regional board for roles across the Gulf.",
      ar: "لوحة إقليمية محاكاة للوظائف في أنحاء الخليج." },
    rule: DEMO_RULE,
  },
  "gulf-two": {
    name: { en: "Gulf job board two (Demo connector)",
      ar: "لوحة وظائف الخليج الثانية (موصل تجريبي)" },
    kind: { en: "A simulated regional board that needs a longer run " +
      "before a closing date.",
    ar: "لوحة إقليمية محاكاة تحتاج مدة أطول قبل تاريخ الإغلاق." },
    rule: { en: "Refuses a posting whose closing date is less than 7 days " +
      "away, in addition to the Demo rule.",
    ar: "يرفض إعلاناً يقل تاريخ إغلاقه عن 7 أيام، إضافة إلى قاعدة العرض " +
      "التجريبي." },
  },
  general: {
    name: { en: "General job board (Demo connector)",
      ar: "لوحة الوظائف العامة (موصل تجريبي)" },
    kind: { en: "A simulated general board for any role.",
      ar: "لوحة عامة محاكاة لأي وظيفة." },
    rule: DEMO_RULE,
  },
} as const;

/** Every line on the job-board screens. Placeholders in {braces} are the
 * same in both languages. Steps are signed off, booked or declined. */
export const W = {
  title: { en: "Job boards (Demo connectors)",
    ar: "لوحات الوظائف (موصلات تجريبية)" },
  lede: { en: "One posting for four labelled Demo connectors. Each board " +
    "is simulated: nothing is sent outside the demo.",
  ar: "إعلان واحد لأربعة موصلات تجريبية معرّفة. كل لوحة محاكاة: لا يُرسل " +
    "شيء خارج العرض التجريبي." },
  demo: { en: "Demo connector", ar: "موصل تجريبي" },
  readOnly: { en: "Only HR posts to these boards. The General manager " +
    "reads the report.",
  ar: "الموارد البشرية وحدها تنشر إلى هذه اللوحات. المدير العام يقرأ " +
    "التقرير." },
  connectorsHead: { en: "The Demo connectors", ar: "الموصلات التجريبية" },
  positionsHead: { en: "Open positions", ar: "الوظائف المفتوحة" },
  noPositions: { en: "No open positions to post.",
    ar: "لا توجد وظائف مفتوحة للنشر." },
  boardsOf: { en: "On {n} of {total} boards", ar: "على {n} من {total} لوحات" },
  reportLink: { en: "Report by board", ar: "تقرير حسب اللوحة" },
  backBoards: { en: "Job boards", ar: "لوحات الوظائف" },
  notFound: { en: "No open position has that reference.",
    ar: "لا توجد وظيفة مفتوحة بهذا المرجع." },
  fixPost: { en: "Edit the job post", ar: "تعديل الإعلان الوظيفي" },
  chooseHead: { en: "Choose boards", ar: "اختيار اللوحات" },
  publishChosen: { en: "Publish to the chosen boards",
    ar: "النشر إلى اللوحات المختارة" },
  statusHead: { en: "Status on each board", ar: "الحالة على كل لوحة" },
  update: { en: "Update", ar: "تحديث" },
  close: { en: "Close", ar: "إغلاق" },
  receive: { en: "Receive demo applications",
    ar: "استقبال طلبات تجريبية" },
  undo: { en: "Undo the latest step", ar: "التراجع عن آخر خطوة" },
  costLabel: { en: "Cost of this posting (demo figure, AED)",
    ar: "تكلفة هذا الإعلان (رقم تجريبي، درهم)" },
  costNote: { en: "A figure you type in for the demo. It is not a price " +
    "list and not a quote from any board.",
  ar: "رقم تكتبه للعرض التجريبي. ليس قائمة أسعار ولا عرض سعر من أي لوحة." },
  saveCost: { en: "Save the cost", ar: "حفظ التكلفة" },
  costBad: { en: "Type an amount in dirhams, up to two decimals.",
    ar: "اكتب مبلغاً بالدرهم، بخانتين عشريتين كحد أقصى." },
  notPublished: { en: "Not published", ar: "غير منشور" },
  published: { en: "Published", ar: "منشور" },
  closed: { en: "Closed", ar: "مغلق" },
  refused: { en: "Refused", ar: "مرفوض" },
  detailPublished: { en: "Since {date}, reference {ref}",
    ar: "منذ {date}، المرجع {ref}" },
  detailClosed: { en: "Closed on {date}", ar: "أُغلق في {date}" },
  detailRefused: { en: "On {date}: {reason}", ar: "في {date}: {reason}" },
  detailNone: { en: "Not on this board yet", ar: "ليس على هذه اللوحة بعد" },
  received: { en: "Applications received: {n}",
    ar: "الطلبات المستلمة: {n}" },
  onPipeline: { en: "On the pipeline from this board: {n}",
    ar: "على خط التوظيف من هذه اللوحة: {n}" },
  didUpdate: { en: "Posting updated on {board}.",
    ar: "تم تحديث الإعلان على {board}." },
  didClose: { en: "Posting closed on {board}.",
    ar: "أُغلق الإعلان على {board}." },
  publishedN: { en: "Publish sent to {n} boards.",
    ar: "أُرسل النشر إلى {n} لوحات." },
  didReceive: { en: "{n} demo applications arrived from {board}.",
    ar: "وصل {n} طلب تجريبي من {board}." },
  didCost: { en: "Cost saved for {board}.", ar: "تم حفظ التكلفة لـ {board}." },
  didUndo: { en: "The latest step on {board} was taken back.",
    ar: "تم التراجع عن آخر خطوة على {board}." },
  moved: { en: "An applicant has moved on the pipeline, so this cannot be " +
    "taken back.",
  ar: "تقدم أحد المتقدمين في خط التوظيف، لذلك لا يمكن التراجع عن هذا." },
  reportTitle: { en: "Report by board", ar: "تقرير حسب اللوحة" },
  reportTable: { en: "Figures by board", ar: "الأرقام حسب اللوحة" },
  reportLede: { en: "Demo figures for each Demo connector. Cost is what HR " +
    "typed in.",
  ar: "أرقام تجريبية لكل موصل تجريبي. التكلفة هي ما كتبته الموارد البشرية." },
  colBoard: { en: "Board", ar: "اللوحة" },
  colPostings: { en: "Postings", ar: "الإعلانات" },
  colApps: { en: "Applications", ar: "الطلبات" },
  colPipeline: { en: "On the pipeline", ar: "على خط التوظيف" },
  colCost: { en: "Cost", ar: "التكلفة" },
  colPerApp: { en: "Cost per application", ar: "التكلفة لكل طلب" },
  notEntered: { en: "Not entered", ar: "لم تُدخل" },
  none: { en: "None yet", ar: "لا شيء بعد" },
  why: { en: "Why this figure", ar: "لماذا هذا الرقم" },
  whyFor: { en: "Why this figure: {fig}", ar: "لماذا هذا الرقم: {fig}" },
  whyLede: { en: "The rule behind the figure, in plain words.",
    ar: "القاعدة وراء الرقم، بكلمات بسيطة." },
  whyPostings: { en: "A posting counts once the board has taken it, for " +
    "each open position.",
  ar: "يُحسب الإعلان بمجرد أن تقبله اللوحة، لكل وظيفة مفتوحة." },
  whyApps: { en: "Demo applications received through this board. Each " +
    "press adds one to four, from the demo's date.",
  ar: "طلبات تجريبية وصلت عبر هذه اللوحة. كل ضغطة تضيف من واحد إلى أربعة." },
  whyPipeline: { en: "Candidates from this board who are not yet hired, " +
    "rejected or withdrawn.",
  ar: "مرشحون من هذه اللوحة لم يُعيَّنوا أو يُرفضوا أو يُسحبوا بعد." },
  whyCost: { en: "The costs HR typed for each posting on this board, added " +
    "together in whole fils. A demo figure, not a price.",
  ar: "التكاليف التي كتبتها الموارد البشرية لكل إعلان على هذه اللوحة، " +
    "بالفلس الكامل. رقم تجريبي لا سعر." },
  whyPerApp: { en: "Cost divided by applications, in whole fils, for the " +
    "positions with a cost recorded. Rounded down.",
  ar: "التكلفة مقسومة على الطلبات، بالفلس الكامل، للوظائف التي سُجّلت " +
    "لها تكلفة. مع التقريب إلى الأدنى." },
} as const satisfies Record<string, Pair>;

/** A refusal's words, keyed by the reason code. */
export const FAIL: Record<JbFail, Pair> = {
  "no-title": { en: "the title is blank", ar: "المسمى فارغ" },
  "no-summary": { en: "the summary is too short",
    ar: "الملخص قصير جداً" },
  "no-duties": { en: "there are no duties", ar: "لا توجد مهام" },
  "no-closing": { en: "there is no closing date",
    ar: "لا يوجد تاريخ إغلاق" },
  "past-closing": { en: "the closing date has passed",
    ar: "تاريخ الإغلاق مضى" },
  "closing-soon": { en: "the closing date is less than 7 days away",
    ar: "تاريخ الإغلاق أقل من 7 أيام" },
};

/** The stored board source and applicant note, with their Arabic. The
 * stored English stays the same; the screens show the words here. */
export const BOARD_WORD = {
  source: { en: "Job board", ar: "لوحة وظائف" },
  note: { en: "Applied through a Demo connector.",
    ar: "تقدّم عبر موصل تجريبي." },
} as const satisfies Record<string, Pair>;

/** The status word for a board's state. */
export const STATUS_KEY = { "not-published": "notPublished",
  published: "published", closed: "closed", refused: "refused" } as const;
