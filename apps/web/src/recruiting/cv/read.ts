import type { CvField, CvRead, EduLevel } from "./types";

/**
 * The CV reader: fixed rules over the text, nothing learnt and nothing
 * guessed. Each rule is written out on the screen beside its result
 * (`cv/` words, "rule.*"), and each result keeps the text it matched.
 * Pure: text and the role's skill list in, fields out.
 */

/** Arabic-Indic and Persian digits as 0 to 9, so "٧ سنوات" reads 7. */
export function normalise(text: string): string {
  return text.replace(/[٠-٩]/g, (c) =>
    String(c.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (c) =>
    String(c.charCodeAt(0) - 0x06F0));
}

const lines = (text: string): string[] => text.split(/\r?\n/)
  .map((l) => l.trim()).filter((l) => l !== "");

const none = <T>(value: T): CvField<T> => ({ value, evidence: null });

const WORD = /^(?:[A-Za-zÀ-ɏ'’-]+|[ء-ي]+)$/;
const LABEL = /^(?:name|الاسم)\s*[:：]\s*(.+)$/i;

/** A line labelled "Name:", else the first line of two to five words
 * of letters only (Latin or Arabic), with no digit and no "@". */
export function readName(text: string): CvField<string> {
  const all = lines(text);
  for (const l of all) {
    const m = LABEL.exec(l);
    if (m !== null) return { value: m[1]!.trim(), evidence: l };
  }
  for (const l of all) {
    const words = l.split(/\s+/);
    if (/[\d@]/.test(l) || words.length < 2 || words.length > 5) continue;
    if (words.every((w) => WORD.test(w))) return { value: l, evidence: l };
  }
  return none("");
}

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;

/** The first text shaped like name@domain.tld. */
export function readEmail(text: string): CvField<string> {
  const m = EMAIL.exec(text);
  return m === null ? none("") : { value: m[0], evidence: m[0] };
}

const PHONE = /\+?\d[\d -]{7,}\d/g;

/** The first run of 9 to 15 digits, allowing a leading +, spaces and
 * dashes. */
export function readPhone(text: string): CvField<string> {
  for (const m of normalise(text).matchAll(PHONE)) {
    const digits = m[0].replace(/\D/g, "").length;
    if (digits >= 9 && digits <= 15) {
      return { value: m[0].trim(), evidence: m[0].trim() };
    }
  }
  return none("");
}

const YEARS = new RegExp("(\\d{1,2})\\s*\\+?\\s*(?:years?|yrs?|" +
  "سنوات|سنة|أعوام|عاما|عامًا)(?![A-Za-z])", "gi");

/** The largest number (up to 50) followed by years, yrs or the Arabic
 * words for years; 0 when there is none. */
export function readYears(text: string): CvField<number> {
  let best: CvField<number> = none(0);
  for (const m of normalise(text).matchAll(YEARS)) {
    const n = Number(m[1]);
    if (n <= 50 && n > best.value) best = { value: n, evidence: m[0] };
  }
  return best;
}

const escape = (s: string): string =>
  s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Each skill of the role's list found as a whole word or phrase,
 * ignoring case; in the list's order. */
export function readSkills(text: string,
  list: readonly string[]): CvField<string[]> {
  const found = list.filter((k) => new RegExp(
    `(?<![A-Za-z0-9])${escape(k)}(?![A-Za-z0-9])`, "i").test(text));
  return { value: found, evidence: found.length === 0 ? null
    : found.join(", ") };
}

const EDU: readonly [EduLevel, RegExp][] = [
  ["doctorate", /\b(?:ph\.?d|doctorate)\b|دكتوراه/i],
  ["master", /\b(?:master|mba|msc|m\.sc)\b|ماجستير/i],
  ["bachelor", /\b(?:bachelor|bsc|b\.sc|ba|bba|bcom)\b|بكالوريوس/i],
  ["diploma", /\bdiploma\b|دبلوم/i],
];

/** The highest level named: doctorate, master, bachelor, diploma. */
export function readEducation(text: string): CvField<EduLevel> {
  for (const [level, re] of EDU) {
    const m = re.exec(text);
    if (m !== null) return { value: level, evidence: m[0] };
  }
  return none("none");
}

/** Every rule over one CV. */
export function readCv(text: string, skills: readonly string[]): CvRead {
  return { name: readName(text), email: readEmail(text),
    phone: readPhone(text), years: readYears(text),
    skills: readSkills(text, skills), education: readEducation(text) };
}
