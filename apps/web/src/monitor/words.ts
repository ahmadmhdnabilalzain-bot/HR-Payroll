// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

type Pair = readonly [en: string, ar: string];

/** Error monitoring and uptime words, English and Arabic together. */
export const WORDS = {
  "demo": ["Demo source: these errors and checks are made up. Nothing " +
    "leaves the browser.", "مصدر تجريبي: هذه الأخطاء والفحوص مختلقة. " +
    "لا شيء يغادر المتصفح."],
  "noPay": ["This page shows no pay and no names. Hide amounts changes " +
    "nothing here.", "لا تعرض هذه الصفحة أي راتب ولا أسماء. إخفاء " +
    "المبالغ لا يغيّر شيئًا هنا."],
  "tab.errors": ["Errors", "الأخطاء"],
  "tab.uptime": ["Uptime", "التشغيل"],
  "tab.rules": ["Alert rules", "قواعد التنبيه"],
  // Errors.
  "e.title": ["Error monitoring", "مراقبة الأخطاء"],
  "e.lede": ["Errors from the app, grouped when they are the same error.",
    "أخطاء التطبيق، مجمّعة عندما تكون الخطأ نفسه."],
  "e.none": ["No errors have been reported.", "لا توجد أخطاء مُبلَّغ عنها."],
  "e.col.msg": ["Error", "الخطأ"],
  "e.col.first": ["First seen", "أول ظهور"],
  "e.col.last": ["Last seen", "آخر ظهور"],
  "e.col.count": ["Count", "العدد"],
  "e.col.seat": ["Seats", "المقاعد"],
  "e.col.route": ["Page", "الصفحة"],
  "e.col.how": ["How it is counted", "كيف يُحسب"],
  "e.how": ["How this is counted", "كيف يُحسب هذا"],
  "e.howTitle": ["How error {fp} is counted", "كيف يُحسب الخطأ {fp}"],
  "e.howText": ["{reports} reports, {count} times in all, by {people} " +
    "people. Reports with the same fingerprint (the kind, the cleaned " +
    "message and the page, hashed) are one error. The count adds each " +
    "report's own count.", "{reports} بلاغات، {count} مرة في المجموع، " +
    "من {people} أشخاص. البلاغات ذات البصمة نفسها (النوع والرسالة " +
    "المنظّفة والصفحة، مجزّأة) خطأ واحد. يجمع العدد عدد كل بلاغ."],
  "e.alerts": ["Alerts fired", "التنبيهات المُطلقة"],
  "e.alertNew": ["New error {fp}", "خطأ جديد {fp}"],
  "e.alertRepeat": ["Error {fp} repeating, {n} so far",
    "الخطأ {fp} يتكرر، {n} حتى الآن"],
  "e.send": ["Send a demo error", "أرسل خطأً تجريبيًا"],
  "e.sendHelp": ["Adds one made-up error to the list, as the app would " +
    "report it. It holds no name and no amount.", "يضيف خطأً مختلقًا " +
    "واحدًا إلى القائمة كما يبلغ عنه التطبيق. لا يحمل اسمًا ولا مبلغًا."],
  "e.sent": ["Demo error sent.", "أُرسل الخطأ التجريبي."],
  "e.sample": ["Cannot read properties of undefined (reading 'items')",
    "Cannot read properties of undefined (reading 'items')"],
  // Uptime.
  "u.title": ["Uptime status", "حالة التشغيل"],
  "u.lede": ["Whether the service answered its two checks: /healthz (the " +
    "process is up) and /readyz (the database answers).",
  "هل أجابت الخدمة عن فحصيها: /healthz (العملية تعمل) و /readyz " +
    "(قاعدة البيانات تجيب)."],
  "u.status.up": ["Up", "تعمل"],
  "u.status.down": ["Down", "متوقفة"],
  "u.status.unknown": ["No checks yet", "لا فحوص بعد"],
  "u.share": ["{pct}% of {n} checks were up", "{pct}% من {n} فحصًا كانت تعمل"],
  "u.last": ["Last check {when}", "آخر فحص {when}"],
  "u.incidents": ["Down periods", "فترات التوقف"],
  "u.noIncidents": ["None.", "لا شيء."],
  "u.incident": ["From {from}, {n} checks down{to}",
    "من {from}، {n} فحوص متوقفة{to}"],
  "u.until": [", up again {when}", "، عادت للعمل {when}"],
  "u.still": [", still down", "، ما زالت متوقفة"],
  "u.spec": ["Only a real database check is written down, at most one " +
    "every five seconds. /healthz checks nothing, so it never counts as " +
    "up.", "يُسجَّل فحص قاعدة البيانات الحقيقي فقط، مرة كل خمس ثوانٍ " +
    "على الأكثر. لا يفحص /healthz شيئًا، فلا يُحسب أبدًا على أنه تشغيل."],
  "u.how": ["How this is worked out", "كيف يُحسب هذا"],
  "u.howText": ["Share up = checks that were up, divided by all checks, " +
    "rounded down to one decimal. A down period starts at the first " +
    "failed check and ends at the next one that is up.",
  "نسبة التشغيل = الفحوص التي كانت تعمل مقسومة على كل الفحوص، " +
    "مقرَّبة للأسفل إلى منزلة عشرية. تبدأ فترة التوقف عند أول فحص فاشل " +
    "وتنتهي عند الفحص التالي الذي يعمل."],
  // Rules.
  "r.title": ["Alert rules", "قواعد التنبيه"],
  "r.lede": ["When an error should tell someone. An alert lands in the " +
    "inbox of the seat the rule names.", "متى يجب أن يخبر الخطأ أحدًا. " +
    "يصل التنبيه إلى صندوق وارد المقعد الذي تسميه القاعدة."],
  "r.version": ["Rule set version {n}", "نسخة مجموعة القواعد {n}"],
  "r.kind.new": ["A new error", "خطأ جديد"],
  "r.kind.threshold": ["{count} times in {minutes} minutes",
    "{count} مرات خلال {minutes} دقيقة"],
  "r.on": ["On", "مفعّلة"],
  "r.off": ["Off", "متوقفة"],
  "r.toggle": ["Switch {name} on or off", "بدّل {name} بين التفعيل والإيقاف"],
  "r.add": ["Add a repeat rule: 3 in 10 minutes",
    "أضف قاعدة تكرار: 3 خلال 10 دقائق"],
  "r.save": ["Save as a new version", "احفظ كنسخة جديدة"],
  "r.saved": ["Rules saved as version {n}.", "حُفظت القواعد كنسخة {n}."],
  "r.notify": ["Tells {id}", "تُخبر {id}"],
  "r.bad": ["These rules cannot be saved.", "لا يمكن حفظ هذه القواعد."],
  "r.repeat": ["Three in ten minutes", "ثلاثة خلال عشر دقائق"],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type Say = (key: WordKey, vars?: Vars) => string;

export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}
