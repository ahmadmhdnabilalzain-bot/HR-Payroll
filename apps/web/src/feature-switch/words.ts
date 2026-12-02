// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Lang } from "../i18n/types";
import type { FeatureId } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** Fill the {by} and {date} holes of a line. */
export const fill = (text: string, v: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);

/** The features, in the order the page lists them. */
export const FEATURE: Record<FeatureId, { title: Pair; what: Pair;
  keywords: Pair }> = {
  projects: {
    title: { en: "Project management", ar: "إدارة المشاريع" },
    what: { en: "Projects with phases and tasks, people planned on them, " +
      "a week grid and a status page. Records hours; posts and pays " +
      "nothing.",
    ar: "مشاريع بمراحل ومهام وأشخاص مخططين عليها وشبكة أسبوعية وصفحة " +
      "حالة. تسجّل الساعات ولا ترحّل قيوداً ولا تدفع شيئاً." },
    keywords: { en: "project projects phase task week grid status setup",
      ar: "المشاريع المشروع مهام مهمة شبكة أسبوعية حالة" },
  },
  forecast: {
    title: { en: "Revenue forecast", ar: "توقعات الإيرادات" },
    what: { en: "A read-only forecast by month from the sales pipeline " +
      "and project hours: best, expected and worst.",
    ar: "توقع للقراءة فقط حسب الشهر من خط المبيعات وساعات المشاريع: " +
      "الأفضل والمتوقع والأسوأ." },
    keywords: { en: "forecast revenue pipeline setup",
      ar: "التوقعات توقع الإيرادات خط المبيعات" },
  },
  // NEEDS NATIVE REVIEW: the Arabic title and description below are
  // authored by Claude.
  "pension-extras": {
    title: { en: "Pension rate table and journal",
      ar: "جدول معدلات التقاعد ويومية التقاعد" },
    what: { en: "Shows the dated GPSSA rate table and a monthly pension " +
      "journal for sign off. Shows only while Compute pension is also on.",
    ar: "يعرض جدول معدلات الهيئة العامة للمعاشات والتأمينات الاجتماعية " +
      "المؤرخ ويومية تقاعد شهرية للتوقيع. يظهر فقط والخيار احتساب " +
      "التقاعد مفعّل أيضاً." },
    keywords: { en: "pension gpssa rate table journal sign off setup",
      ar: "تقاعد معدلات جدول يومية توقيع الإعداد" },
  },
  preboarding: {
    title: { en: "Pre-boarding", ar: "ما قبل الالتحاق" },
    what: { en: "Joiners upload papers and fill in details before day one.",
      ar: "ينشر المنضمون الأوراق ويملؤون البيانات قبل اليوم الأول." },
    keywords: { en: "pre-boarding onboarding new hire documents setup",
      ar: "ما قبل التوظيف التعيين الجدد مستندات إعداد" },
  },
  candidate: {
    title: { en: "Candidate portal", ar: "بوابة المرشح" },
    what: { en: "Candidates see their status, interview times and offers " +
      "through a private link.",
    ar: "يرى المرشحون حالتهم ومواعيد المقابلات والعروض عبر رابط خاص." },
    keywords: { en: "candidate portal status interview offer applicant setup",
      ar: "بوابة المرشح حالة مقابلة عرض المتقدم إعداد" },
  },
  benefits: {
    title: { en: "Benefits and perks", ar: "المزايا والمنافع" },
    what: { en: "A catalogue of benefits, who is eligible, and a company " +
      "report.",
    ar: "كتالوج المزايا والمؤهلين لها وتقرير الشركة." },
    keywords: { en: "benefits perks catalogue eligible allowance setup",
      ar: "المزايا المنافع كتالوج مؤهل بدل إعداد" },
  },
  "demo-connectors": {
    title: { en: "Demo connectors", ar: "الموصّلات التجريبية" },
    what: { en: "Two labelled demo connectors with fictional data: a sales " +
      "system and an issue tracker, each with a run log. Nothing leaves " +
      "the app.",
    ar: "موصّلان تجريبيان موسومان ببيانات وهمية: نظام مبيعات ومتتبّع " +
      "مسائل، ولكل منهما سجل تشغيل. لا يخرج شيء من التطبيق." },
    keywords: { en: "demo connectors sales issue tracker setup",
      ar: "موصلات الموصّلات تجريبية تجريبي مبيعات مسائل" },
  },
  // NEEDS NATIVE REVIEW: the Arabic for the four security rows below is
  // authored by Claude, not yet confirmed by a native speaker.
  "ip-allow-list": {
    title: { en: "Sign-in networks", ar: "شبكات تسجيل الدخول" },
    what: { en: "The page where IT and HR list the networks people may " +
      "sign in from. Off hides the page and keeps the list as it is.",
    ar: "الصفحة التي تسرد فيها تقنية المعلومات والموارد البشرية الشبكات " +
      "التي يجوز تسجيل الدخول منها. الإيقاف يخفي الصفحة " +
      "ويُبقي القائمة كما هي." },
    keywords: { en: "sign-in network ip address allow list range cidr security",
      ar: "شبكات الشبكة تسجيل الدخول عنوان ip قائمة السماح نطاق أمان" },
  },
  "sign-in-code": {
    // The name the feature shipped with (24a611047); the Setup page's
    // heading (secSignCode.setupTitle) carries the same words.
    title: { en: "Sign-in with a mobile code",
      ar: "تسجيل الدخول برمز يُرسل إلى الهاتف" },
    what: { en: "Adds a one-time code step after a person is chosen at " +
      "sign-in. Uses the demo SMS connector: no text message is sent.",
    ar: "يضيف خطوة رمز لمرة واحدة بعد اختيار الشخص عند تسجيل الدخول. " +
      "يستخدم موصل الرسائل النصية التجريبي: لا تُرسل أي رسالة نصية." },
    keywords: { en: "sign-in mobile code sms text one-time second step " +
      "security",
      ar: "تسجيل الدخول رمز الهاتف رسالة نصية خطوة ثانية أمان" },
  },
  // The four sales and service desk seats (crm/seats.ts). Off by default:
  // the role menu offers only the default seats until this is on.
  "sales-seats": {
    title: { en: "Sales and service desk seats",
      ar: "مقاعد المبيعات ومكتب الخدمة" },
    what: { en: "Four sign-in seats for the sales and service desk teams: " +
      "sales manager, sales representative, service desk manager and " +
      "service desk agent. Off: the role menu offers the default seats " +
      "only.",
    ar: "أربعة مقاعد دخول لفرق المبيعات ومكتب الخدمة: مدير المبيعات ومندوب " +
      "المبيعات ومدير مكتب الخدمة وموظف مكتب الخدمة. الإيقاف: قائمة الأدوار " +
      "تعرض المقاعد الافتراضية فقط." },
    keywords: { en: "sales seat sales manager representative service desk " +
      "agent role menu",
      ar: "مبيعات مقعد مدير المبيعات مندوب مكتب الخدمة موظف قائمة الأدوار" },
  },
  "support-access": {
    title: { en: "Support access", ar: "وصول الدعم الفني" },
    what: { en: "Time-limited seats for a support vendor, each with its " +
      "own scopes. Pay is never open to support. Off: no seat can be " +
      "granted or opened.",
    ar: "مقاعد محدودة المدة لفريق دعم خارجي، لكل منها نطاقاتها. الأجور " +
      "لا تُفتح للدعم أبداً. الإيقاف: لا يمكن منح أي مقعد ولا فتحه." },
    keywords: { en: "support vendor seat grant revoke access scope security",
      ar: "الدعم الفني مقعد منح سحب وصول نطاق أمان" },
  },
  "uae-pass": {
    title: { en: "UAE Pass sign-in", ar: "تسجيل الدخول بواسطة UAE Pass" },
    what: { en: "Adds a Sign in with UAE Pass (Demo connector) button to " +
      "the sign-in screen. No UAE Pass service is contacted.",
    ar: "يضيف زر تسجيل الدخول بواسطة UAE Pass (موصل تجريبي) إلى شاشة " +
      "تسجيل الدخول. لا يتم الاتصال بأي خدمة UAE Pass." },
    keywords: { en: "uae pass emirates id national sign-in demo security",
      ar: "uae pass الهوية الإماراتية تسجيل الدخول تجريبي أمان" },
  },
  // NEEDS NATIVE REVIEW: the Arabic of the three C4 features is new.
  sso: {
    title: { en: "Single sign-on", ar: "تسجيل الدخول الموحّد" },
    what: { en: "A demo identity provider and a sign-in log, for HR and " +
      "the General manager. Nothing is linked to a real company " +
      "directory.",
    ar: "مزوّد هوية تجريبي وسجل دخول، للموارد البشرية والمدير العام. " +
      "لا يُربط شيء بدليل شركة حقيقي." },
    keywords: { en: "single sign on sso directory login identity provider demo",
      ar: "تسجيل الدخول الموحد هوية مزود" },
  },
  webhooks: {
    title: { en: "Webhooks", ar: "خطافات الويب" },
    what: { en: "Demo webhooks: event types, an endpoint form, and signed " +
      "deliveries with replay. Nothing is sent outside the app.",
    ar: "خطافات ويب تجريبية: أنواع الأحداث ونموذج نقطة الاستقبال " +
      "والتسليمات الموقّعة مع الإعادة. لا يُرسل شيء خارج التطبيق." },
    keywords: { en: "webhook webhooks endpoint event signed replay",
      ar: "خطاف خطافات نقطة الاستقبال توقيع إعادة" },
  },
  notices: {
    title: { en: "Notices by e-mail and chat",
      ar: "الإشعارات بالبريد والدردشة" },
    what: { en: "Notice preferences by kind, a daily digest and the demo " +
      "mailbox. Chat is a Demo connector and is not connected.",
    ar: "تفضيلات الإشعارات حسب النوع وملخص يومي وصندوق البريد التجريبي. " +
      "الدردشة موصّل تجريبي غير متصل." },
    keywords: { en: "notice notices e-mail email chat digest mailbox",
      ar: "إشعار إشعارات بريد دردشة ملخص صندوق" },
  },
  "directory-sync": {
    title: { en: "Directory sync (Demo connector)",
      ar: "مزامنة الدليل (موصّل تجريبي)" },
    what: { en: "Keeps people and groups in step with the company's " +
      "directory through two Demo connectors. A preview is signed off " +
      "by IT before it is applied. Nothing is ever deleted.",
    ar: "تُبقي الأشخاص والمجموعات متوافقة مع دليل المؤسسة عبر موصّلين " +
      "تجريبيين. تُوقَّع المعاينة من تقنية المعلومات قبل تطبيقها. لا يُحذف " +
      "شيء أبداً." },
    keywords: { en: "directory sync groups people preview demo connector",
      ar: "دليل مزامنة مجموعات أشخاص معاينة موصل تجريبي" },
  },
  "notice-channels": {
    title: { en: "Chat and messaging notices (Demo connector)",
      ar: "إشعارات الدردشة والرسائل (موصّل تجريبي)" },
    what: { en: "Sends notices and sign-off requests to Demo connectors for " +
      "chat tools, a messaging app and SMS. Each person opts in for their " +
      "own address.",
    ar: "يرسل الإشعارات وطلبات التوقيع إلى موصّلات تجريبية لأدوات " +
      "الدردشة وتطبيق الرسائل والرسائل النصية. يشترك كل شخص لعنوانه " +
      "الخاص." },
    keywords: { en: "notice chat messaging sms channels demo connector",
      ar: "إشعار دردشة رسائل نصية قنوات موصل تجريبي" },
  },
  "esign-provider": {
    title: { en: "Signature providers (Demo connector)",
      ar: "مزودو التوقيع (موصّل تجريبي)" },
    what: { en: "Sends documents for signature through a Demo signature " +
      "provider. Built-in signing stays the default and the fallback.",
    ar: "يرسل المستندات للتوقيع عبر مزود توقيع تجريبي. يبقى التوقيع " +
      "المدمج هو الافتراضي والبديل." },
    keywords: { en: "signature e-sign provider documents sign demo connector",
      ar: "توقيع إلكتروني مزود مستندات موصل تجريبي" },
  },
  "acct-split": {
    title: { en: "Pay to several accounts", ar: "الراتب على عدة حسابات" },
    what: { en: "An employee asks to split net pay between accounts; HR " +
      "signs off the split and a second person signs off bank changes. " +
      "Demo data only.",
    ar: "يطلب الموظف تقسيم صافي الراتب بين حسابات؛ وتعتمد الموارد البشرية " +
      "التقسيم ويعتمد شخص ثانٍ تغييرات البنك. بيانات تجريبية فقط." },
    keywords: { en: "pay split accounts two bank iban sign off setup",
      ar: "راتب تقسيم حسابات بنك آيبان اعتماد إعداد" },
  },
  "bank-direct": {
    title: { en: "Direct bank payment status",
      ar: "حالة الدفع البنكي المباشر" },
    what: { en: "The payment status tab, with a Demo connector. Nothing " +
      "is sent to a real bank.",
    ar: "تبويب حالة الدفع في قناة الدفع البنكية، مع موصّل تجريبي. لا يُرسل " +
      "شيء إلى بنك حقيقي." },
    keywords: { en: "direct bank payment status channel demo connector setup",
      ar: "دفع بنكي مباشر حالة قناة موصل تجريبي إعداد" },
  },
  dews: {
    title: { en: "DIFC savings scheme (DEWS)", ar: "نظام الادخار (DEWS)" },
    what: { en: "The DIFC employer setting for the savings scheme on the pay " +
      "run. Off, the pay run is unchanged.",
    ar: "إعداد صاحب العمل في مركز دبي المالي العالمي لنظام الادخار في " +
      "مسير الرواتب. متوقف، يبقى مسير الرواتب كما هو." },
    keywords: { en: "difc dews savings scheme employer pay run setup",
      ar: "مركز دبي المالي ادخار صاحب العمل مسير الرواتب إعداد" },
  },
  "bonus-pool": {
    title: { en: "Bonus pool drafts", ar: "مسودات مجمع المكافآت" },
    what: { en: "Draft bonus pools on the bonus page, for the sign-off " +
      "trail. Nothing is paid from a draft.",
    ar: "مسودات مجمع المكافآت في صفحة المكافآت، لسجل الاعتماد. لا يُدفع " +
      "شيء من المسودة." },
    keywords: { en: "bonus pool draft sign off trail setup",
      ar: "مجمع مكافآت مسودة اعتماد سجل إعداد" },
  },
  geofence: {
    title: { en: "Geofence rules for clock-in",
      ar: "قواعد السياج الجغرافي لتسجيل الحضور" },
    what: { en: "Clock-in is placed against the work sites. A clock-in "
      + "outside a site is recorded and flagged for HR review, not "
      + "refused, unless HR turns refusal on. No coordinates are kept "
      + "in the audit.",
    ar: "يُقارن تسجيل الحضور بمواقع العمل. التسجيل خارج الموقع يُسجَّل "
      + "ويُعلَّم لمراجعة الموارد البشرية ولا يُرفض، إلا إذا فعّلت "
      + "الموارد البشرية الرفض. لا تُحفظ الإحداثيات في سجل التدقيق." },
    keywords: { en: "geofence clock-in site location distance review setup",
      ar: "سياج جغرافي تسجيل حضور موقع مسافة مراجعة إعداد" },
  },
};

export const W = {
  refuseOn: { en: "Refuse outside the site: on (turn off)",
    ar: "رفض خارج الموقع: مفعّل (إيقاف)" },
  refuseOff: { en: "Refuse outside the site: off (turn on)",
    ar: "رفض خارج الموقع: متوقف (تشغيل)" },
  title: { en: "Feature switches", ar: "مفاتيح الميزات" },
  keywords: { en: "feature switch on off projects forecast demo " +
    "connectors setup single sign-on webhooks notices digest " +
    "pre-boarding candidate portal benefits perks geofence clock-in",
  ar: "مفاتيح الميزات تشغيل إيقاف المشاريع التوقعات الموصّلات " +
    "تسجيل الدخول الموحّد الخطافات الإشعارات" },
  lede: { en: "Each feature is off until HR or the General manager " +
    "switches it on. Switching one off hides its pages and keeps " +
    "everything entered.",
  ar: "كل ميزة متوقفة حتى تشغّلها الموارد البشرية أو المدير العام. " +
    "إيقاف الميزة يخفي صفحاتها ويُبقي ما أُدخل." },
  on: { en: "On", ar: "مفعّلة" },
  off: { en: "Off", ar: "متوقفة" },
  readOnly: { en: "Only HR and the General manager can change these.",
    ar: "الموارد البشرية والمدير العام فقط يمكنهم التغيير." },
  lastBy: { en: "Last change: {by}, {date}.",
    ar: "آخر تغيير: {by}، {date}." },
  never: { en: "Not changed yet.", ar: "لم تتغير بعد." },
  undo: { en: "Undo last change", ar: "التراجع عن آخر تغيير" },
  // The refusal a seat that may not open the page sees (Refused.tsx).
  outside: { en: "You cannot open this page.",
    ar: "لا يمكنك فتح هذه الصفحة." },
} as const satisfies Record<string, Pair>;
