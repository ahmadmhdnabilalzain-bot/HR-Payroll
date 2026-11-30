/**
 * Arabic wording for the values merged into the Arabic text of a letter: dates, length of
 * service, nationality, titles. Pure, tested in arabic-values.test.ts. Amounts in words are in
 * src/lib/arabic-numbers.ts.
 */
import { monthsBetween, type Gender } from "./render";

/** Gregorian month names as used in the UAE and the Gulf. */
const MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

const dubaiParts = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "Asia/Dubai",
});

/** "15 نوفمبر 2026": the Gregorian date in Arabic, on the UAE calendar day, in Western digits. */
export function arabicLongDate(value: Date): string {
  const parts = dubaiParts.formatToParts(value);
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return `${part("day")} ${MONTHS[part("month") - 1]} ${part("year")}`;
}

/** The forms of a noun counted with a figure: one, two, a few (3 to 10), many (11 and over). */
type CountForms = { one: string; two: string; few: string; many: string };

const YEAR: CountForms = { one: "سنة واحدة", two: "سنتان", few: "سنوات", many: "سنة" };
const MONTH: CountForms = { one: "شهر واحد", two: "شهران", few: "أشهر", many: "شهراً" };

/** "5 سنوات", "سنتان", "11 شهراً": a count written with a figure and the noun in the form it requires. */
function counted(n: number, forms: CountForms): string {
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;
  return `${n} ${n <= 10 ? forms.few : forms.many}`;
}

/** "5 سنوات و8 أشهر" between two dates. */
export function arabicServiceLength(from: Date, to: Date): string {
  const months = monthsBetween(from, to);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [years ? counted(years, YEAR) : "", rest ? counted(rest, MONTH) : ""].filter(Boolean);
  return parts.join(" و") || "أقل من شهر";
}

/** "السيد" or "السيدة"; blank when the gender is not recorded. */
export function arabicCourtesyTitle(gender: Gender): string {
  if (gender === "F") return "السيدة";
  return gender === "M" ? "السيد" : "";
}

/**
 * Nationalities as they read after "الجنسية" (feminine, definite): "الجنسية الهندية". Keys are
 * the English adjective in lower case.
 */
const NATIONALITIES: Record<string, string> = {
  afghan: "الأفغانية",
  algerian: "الجزائرية",
  american: "الأمريكية",
  australian: "الأسترالية",
  bahraini: "البحرينية",
  bangladeshi: "البنغلاديشية",
  british: "البريطانية",
  canadian: "الكندية",
  chinese: "الصينية",
  egyptian: "المصرية",
  emirati: "الإماراتية",
  eritrean: "الإريترية",
  ethiopian: "الإثيوبية",
  filipino: "الفلبينية",
  french: "الفرنسية",
  german: "الألمانية",
  ghanaian: "الغانية",
  indian: "الهندية",
  indonesian: "الإندونيسية",
  iranian: "الإيرانية",
  iraqi: "العراقية",
  italian: "الإيطالية",
  jordanian: "الأردنية",
  kenyan: "الكينية",
  kuwaiti: "الكويتية",
  lebanese: "اللبنانية",
  libyan: "الليبية",
  malaysian: "الماليزية",
  moroccan: "المغربية",
  nepalese: "النيبالية",
  nepali: "النيبالية",
  nigerian: "النيجيرية",
  omani: "العمانية",
  pakistani: "الباكستانية",
  palestinian: "الفلسطينية",
  qatari: "القطرية",
  russian: "الروسية",
  saudi: "السعودية",
  somali: "الصومالية",
  spanish: "الإسبانية",
  "sri lankan": "السريلانكية",
  sudanese: "السودانية",
  syrian: "السورية",
  thai: "التايلاندية",
  tunisian: "التونسية",
  turkish: "التركية",
  ugandan: "الأوغندية",
  ukrainian: "الأوكرانية",
  vietnamese: "الفيتنامية",
  yemeni: "اليمنية",
};

/** The nationality in Arabic, or the English word when it is not in the list (never a guess). */
export function arabicNationality(english: string | null | undefined): string {
  const value = (english ?? "").trim();
  return NATIONALITIES[value.toLowerCase()] ?? value;
}

const ARABIC_LETTER = /[؀-ۿ]/;
const LEFT_TO_RIGHT_ISOLATE = "⁦";
const POP_ISOLATE = "⁩";

/**
 * Prepares values for an Arabic (right-to-left) text. A value with no Arabic letters (a figure,
 * an IBAN, an English name) is wrapped in invisible left-to-right isolate marks; without them a
 * browser reorders its parts ("AE07 0331 2345" would print with the groups reversed).
 */
export function forArabicText(values: Record<string, string>): Record<string, string> {
  // Line by line: an isolate cannot span a line break.
  const wrapLine = (line: string) =>
    line.trim() && !ARABIC_LETTER.test(line) ? `${LEFT_TO_RIGHT_ISOLATE}${line}${POP_ISOLATE}` : line;
  const wrap = (value: string) => value.split("\n").map(wrapLine).join("\n");
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, wrap(value)]));
}

/**
 * A name or title that is written in Latin letters (no Arabic one is on record), kept together as one
 * unit inside an Arabic sentence. Without this the browser moves the Latin word to the line's far end
 * and the sentence seems to stop short ("... وظيفة" with the job title elsewhere).
 */
export function isolatedInArabic(value: string): string {
  const text = value.trim();
  return /[A-Za-z]/.test(text) ? `\u2068${text}\u2069` : text;
}
