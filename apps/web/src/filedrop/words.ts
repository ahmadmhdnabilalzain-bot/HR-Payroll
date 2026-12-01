// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker.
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
