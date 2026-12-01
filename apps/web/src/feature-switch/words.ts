// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Lang } from "../i18n/types";
import type { FeatureId } from "./mirror";

export interface Pair { en: string; ar: string }

export const pick = (p: Pair, lang: Lang): string => p[lang];

/** Fill the {by} and {date} holes of a line. */
export const fill = (text: string, v: Record<string, string>): string =>
  text.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);

/** The three features, in the order the page lists them. */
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
    title: { en: "Sign-in with a mobile code",
      ar: "تسجيل الدخول برمز الهاتف" },
    what: { en: "Adds a one-time code step after a person is chosen at " +
      "sign-in. Uses the demo SMS connector: no text message is sent.",
    ar: "يضيف خطوة رمز لمرة واحدة بعد اختيار الشخص عند تسجيل الدخول. " +
      "يستخدم موصل الرسائل النصية التجريبي: لا تُرسل أي رسالة نصية." },
    keywords: { en: "sign-in mobile code sms text one-time second step " +
      "security",
      ar: "تسجيل الدخول رمز الهاتف رسالة نصية خطوة ثانية أمان" },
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
};

export const W = {
  title: { en: "Feature switches", ar: "مفاتيح الميزات" },
  keywords: { en: "feature switch on off projects forecast demo " +
    "connectors setup",
  ar: "مفاتيح الميزات تشغيل إيقاف المشاريع التوقعات الموصّلات" },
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
} as const satisfies Record<string, Pair>;
