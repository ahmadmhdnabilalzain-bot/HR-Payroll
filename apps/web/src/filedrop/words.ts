// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Bilingual, ProblemCode } from "./model";

/**
 * The file drop's words, English and Arabic together. Each key holds an
 * [en, ar] pair; {name} marks a placeholder that both halves share. A
 * test holds that every key has both halves with the same placeholders.
 */
export const WORDS = {
  "fail.title": ["Delivery failed",
    "فشل التسليم"], // NEEDS NATIVE REVIEW
  "fail.body": ["{file} did not reach {dest} on the demo server: {reason}. " +
    "Nothing was sent outside the demo.",
  "لم يصل الملف {file} إلى {dest} على خادم العرض: {reason}. " +
    "لم يُرسَل شيء خارج العرض."], // NEEDS NATIVE REVIEW
  "reason.connect": ["the connection was refused",
    "رُفض الاتصال"], // NEEDS NATIVE REVIEW
  "reason.write": ["the write was refused",
    "رُفضت الكتابة"], // NEEDS NATIVE REVIEW
  "problem.host-not-demo": ["The host must end in .demo.invalid",
    "يجب أن ينتهي اسم المضيف بـ .demo.invalid"], // NEEDS NATIVE REVIEW
  "problem.path-invalid": ["The path must be absolute, without .., " +
    "and 120 characters or fewer",
  "يجب أن يكون المسار مطلقًا، دون ..، وألا يتجاوز 120 حرفًا"],
  // NEEDS NATIVE REVIEW
  "problem.keyref-invalid": ["Use a short label such as Demo key 1, " +
    "not a secret",
  "استخدم تسمية قصيرة مثل Demo key 1 وليس سرًا"], // NEEDS NATIVE REVIEW
  "problem.pattern-invalid": ["The file name pattern is empty or has an " +
    "unknown token",
  "نمط اسم الملف فارغ أو يحتوي على رمز غير معروف"], // NEEDS NATIVE REVIEW
  "problem.name": ["Enter a name of 60 characters or fewer.",
    "أدخل اسمًا من 60 حرفًا أو أقل."], // NEEDS NATIVE REVIEW
  "problem.key": ["Type the key once to save the destination.",
    "اكتب المفتاح مرة واحدة لحفظ الوجهة."], // NEEDS NATIVE REVIEW
  "ui.title": ["Reports by SFTP", "التقارير عبر SFTP"], // NEEDS NATIVE REVIEW
  "ui.lede": ["Send scheduled report files to a bank or another file " +
    "server over SFTP. Each report goes to one destination on a daily " +
    "or monthly schedule.",
  "أرسل ملفات التقارير المجدولة إلى بنك أو خادم ملفات آخر عبر SFTP. " +
    "يُرسل كل تقرير إلى وجهة واحدة وفق جدول يومي أو شهري."],
  // NEEDS NATIVE REVIEW
  "ui.demo": ["Demo connector. No real server is contacted, and nothing " +
    "leaves the demo.",
  "موصل تجريبي. لا يُتصل بأي خادم حقيقي، ولا يغادر شيء العرض التجريبي."],
  // NEEDS NATIVE REVIEW
  "ui.onlyHr": ["Only HR and the General manager can change these.",
    "الموارد البشرية والمدير العام فقط يمكنهم تغيير هذه الإعدادات."],
  // NEEDS NATIVE REVIEW
  "nav.destinations": ["Destinations", "الوجهات"], // NEEDS NATIVE REVIEW
  "nav.schedules": ["Schedules", "الجداول"], // NEEDS NATIVE REVIEW
  "nav.log": ["Delivery log", "سجل التسليم"], // NEEDS NATIVE REVIEW
  "dest.title": ["Destinations", "الوجهات"], // NEEDS NATIVE REVIEW
  "dest.none": ["No destinations yet. Add one below.",
    "لا توجد وجهات بعد. أضف واحدة أدناه."], // NEEDS NATIVE REVIEW
  "dest.keyStored": ["Key stored", "تم حفظ المفتاح"], // NEEDS NATIVE REVIEW
  "dest.add": ["Add destination", "إضافة وجهة"], // NEEDS NATIVE REVIEW
  "dest.name": ["Name", "الاسم"], // NEEDS NATIVE REVIEW
  "dest.host": ["Host (must end in .demo.invalid)",
    "المضيف (يجب أن ينتهي بـ .demo.invalid)"], // NEEDS NATIVE REVIEW
  "dest.path": ["Folder path", "مسار المجلد"], // NEEDS NATIVE REVIEW
  "dest.key": ["Key (typed once, never shown again)",
    "المفتاح (يُكتب مرة واحدة ولا يُعرض مرة أخرى)"], // NEEDS NATIVE REVIEW
  "sched.title": ["Schedules", "الجداول"], // NEEDS NATIVE REVIEW
  "sched.lede": ["Each report stays off until you switch it on. Choose a " +
    "destination first.",
  "كل تقرير متوقف حتى تشغّله. اختر الوجهة أولًا."], // NEEDS NATIVE REVIEW
  "sched.noDest": ["Add a destination first.", "أضف وجهة أولًا."],
  // NEEDS NATIVE REVIEW
  "sched.destination": ["Destination", "الوجهة"], // NEEDS NATIVE REVIEW
  "sched.cadence": ["Schedule", "الجدول"], // NEEDS NATIVE REVIEW
  "sched.day": ["Day of month", "يوم من الشهر"], // NEEDS NATIVE REVIEW
  "sched.on": ["On", "مفعّل"], // NEEDS NATIVE REVIEW
  "sched.save": ["Save schedule", "حفظ الجدول"], // NEEDS NATIVE REVIEW
  "sched.sendNow": ["Send now", "إرسال الآن"], // NEEDS NATIVE REVIEW
  "sched.outcome": ["Demo outcome", "نتيجة العرض"], // NEEDS NATIVE REVIEW
  "cadence.daily": ["Daily", "يومياً"], // NEEDS NATIVE REVIEW
  "cadence.monthly": ["Monthly", "شهرياً"], // NEEDS NATIVE REVIEW
  "state.on": ["On", "مفعّل"], // NEEDS NATIVE REVIEW
  "state.off": ["Off", "متوقف"], // NEEDS NATIVE REVIEW
  "outcome.delivered": ["Delivered", "تم التسليم"], // NEEDS NATIVE REVIEW
  "outcome.connect": ["Fail at connect", "فشل عند الاتصال"],
  // NEEDS NATIVE REVIEW
  "outcome.write": ["Fail at write", "فشل عند الكتابة"], // NEEDS NATIVE REVIEW
  "log.title": ["Delivery log", "سجل التسليم"], // NEEDS NATIVE REVIEW
  "log.none": ["No deliveries yet.", "لا توجد عمليات تسليم بعد."],
  // NEEDS NATIVE REVIEW
  "log.col.report": ["Report", "التقرير"], // NEEDS NATIVE REVIEW
  "log.col.destination": ["Destination", "الوجهة"], // NEEDS NATIVE REVIEW
  "log.col.file": ["File", "الملف"], // NEEDS NATIVE REVIEW
  "log.col.outcome": ["Outcome", "النتيجة"], // NEEDS NATIVE REVIEW
  "log.col.when": ["When", "الوقت"], // NEEDS NATIVE REVIEW
  "log.failed": ["Failed: {reason}", "فشل: {reason}"], // NEEDS NATIVE REVIEW
  "inbox.title": ["Inbox notes", "ملاحظات الوارد"], // NEEDS NATIVE REVIEW
  "outbox.title": ["Demo outbox", "صندوق الصادر التجريبي"],
  // NEEDS NATIVE REVIEW
  "outbox.lede": ["Files that reached the demo server. Nothing was sent " +
    "outside the demo.",
  "الملفات التي وصلت إلى خادم العرض التجريبي. لم يُرسل شيء خارج العرض."],
  // NEEDS NATIVE REVIEW
  "outbox.none": ["No files on the demo server yet.",
    "لا توجد ملفات على خادم العرض بعد."], // NEEDS NATIVE REVIEW
  "report.bank-pay": ["Payroll bank file", "ملف الرواتب البنكي"],
  // NEEDS NATIVE REVIEW
  "report.leave-register": ["Leave register", "سجل الإجازات"],
  // NEEDS NATIVE REVIEW
  "report.pension": ["Pension contributions", "اشتراكات التقاعد"],
  // NEEDS NATIVE REVIEW
  "audit.dest": ["{who} added the SFTP destination {name} ({host}).",
    "أضاف {who} الوجهة {name} ({host}) لملفات SFTP."],
  // NEEDS NATIVE REVIEW
  "audit.schedOn": ["{who} switched {report} on, sent to {name}.",
    "شغّل {who} تقرير {report} وأرسله إلى {name}."],
  // NEEDS NATIVE REVIEW
  "audit.schedOff": ["{who} switched {report} off.",
    "أوقف {who} تقرير {report}."], // NEEDS NATIVE REVIEW
  "audit.send": ["{who} sent {report} to {name} ({host}): {outcome}.",
    "أرسل {who} تقرير {report} إلى {name} ({host}): {outcome}."],
  // NEEDS NATIVE REVIEW
  "audit.delivered": ["delivered", "تم التسليم"], // NEEDS NATIVE REVIEW
  "audit.failed": ["failed", "فشل"], // NEEDS NATIVE REVIEW
} as const;

export type Lang = "en" | "ar";
export type WordKey = keyof typeof WORDS;
export type Vars = Readonly<Record<string, string | number>>;

/** The catalogue key for each problem code, so the page can show it. */
export const PROBLEM_KEY: Record<ProblemCode, WordKey> = {
  "host-not-demo": "problem.host-not-demo",
  "path-invalid": "problem.path-invalid",
  "keyref-invalid": "problem.keyref-invalid",
  "pattern-invalid": "problem.pattern-invalid",
};

/** One word in one language, with {name} placeholders filled from vars. */
export function say(lang: Lang, key: WordKey, vars: Vars = {}): string {
  const pair = WORDS[key];
  const text: string = lang === "en" ? pair[0] : pair[1];
  return text.replace(/\{(\w+)\}/g, (whole: string, name: string) =>
    name in vars ? String(vars[name]) : whole);
}

/** A word in both languages. */
export function bilingual(key: WordKey, vars: Vars = {}): Bilingual {
  return { en: say("en", key, vars), ar: say("ar", key, vars) };
}
