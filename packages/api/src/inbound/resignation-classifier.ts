/**
 * Pure, deterministic reading of an inbound mail: does it read as a
 * resignation notice written by the sender themselves? No AI call, no
 * clock, no network. Who the sender is (a known employee, mail
 * authenticated) is decided elsewhere; this only reads words.
 *
 * Rules, in order:
 * 1. Quoted lines (starting with ">") are ignored, and Arabic digits
 *    and letter variants are normalised before matching.
 * 2. A forwarded mail (Fwd/Fw subject, or a "Forwarded message" or
 *    "Original message" marker) never matches: the sender is passing
 *    on somebody else's words, not giving their own notice.
 * 3. A mail matches only on a first-person phrase in the subject or
 *    body ("I resign", "my resignation", "tender my resignation",
 *    "أقدم استقالتي", "استقالتي"). A bare subject such as "Resignation
 *    - Sara" never matches: it can be about somebody else. "This is my
 *    notice" and "I submit my notice" count only with "resign" close by.
 * 4. "Last working day" on its own never matches.
 * 5. A last working day is read only when a date is written within 60
 *    characters after a last WORKING day phrase ("last working day",
 *    "last day of work", "آخر يوم عمل"), as an ISO date (2026-12-31) or
 *    "31 December 2026". A bare "last day" anchors nothing. A date that
 *    is not on the calendar gives null. Nothing is guessed.
 */

export interface MailText { subject: string; text: string }

export interface ResignationReading {
  isResignation: boolean;
  /** The normalised phrases that matched, in order of appearance. */
  matchedPhrases: string[];
  /** ISO date written plainly in the mail, else null. */
  lastWorkingDay: string | null;
}

const NO: ResignationReading = { isResignation: false, matchedPhrases: [],
  lastWorkingDay: null };

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Lower case, Arabic digits to ASCII, Arabic letters unified. */
export function normalise(s: string): string {
  return s.normalize("NFKC")
    .replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)))
    .replace(/[ً-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي")
    .toLowerCase().replace(/[ \t\r\f\v ]+/g, " ");
}

const unquoted = (s: string) => s.split("\n")
  .filter((l) => !l.trimStart().startsWith(">")).join("\n");

const FORWARDED = [/^\s*(fwd?|fw|تحويل|اعادة توجيه)\s*:/,
  /-{2,}\s*forwarded message/, /begin forwarded message/,
  /-{2,}\s*original message/, /^\s*forwarded message/m,
  /رسالة محولة/, /رسالة معاد توجيهها/];

const re = (...p: string[]) => new RegExp(p.join(""));
const FORMAL = "(?:formal\\s+)?";

/** First-person phrases, English then Arabic (already normalised). */
const PHRASES: RegExp[] = [
  re("\\bi\\s+(?:hereby\\s+|would\\s+like\\s+to\\s+|wish\\s+to\\s+|",
    "want\\s+to\\s+|am\\s+writing\\s+to\\s+)?resign\\b"),
  re("\\bi\\s+am\\s+(?:hereby\\s+)?resigning\\b"),
  re("\\bi\\s+(?:hereby\\s+)?(?:tender|submit|give|hand\\s+in|offer)\\s+",
    "my\\s+", FORMAL, "resignation\\b"),
  re("\\bmy\\s+", FORMAL,
    "(?:resignation|notice\\s+of\\s+resignation)\\b"),
  re("\\bthis\\s+is\\s+my\\s+", FORMAL, "resignation\\b"),
  /استقالتي/, /اقدم\s+(?:لكم\s+)?استقالة/, /استقيل\s+من/,
  /(?:^|\s)استقيل(?:\s|$)/,
  /ارغب\s+في\s+الاستقالة/, /انوي\s+الاستقالة/, /اتقدم\s+باستقالتي/,
];

/** "my notice" phrases: first person, but a notice can be of anything
 * (a lease, a move), so "resign" must be written close by. */
const NOTICE_PHRASES: RegExp[] = [
  re("\\bi\\s+(?:hereby\\s+)?(?:tender|submit|give|hand\\s+in|offer)\\s+",
    "my\\s+", FORMAL, "notice\\b"),
  re("\\bthis\\s+is\\s+my\\s+", FORMAL, "notice\\b"),
];
const NEAR = 60;

/** Only a last WORKING day phrase anchors a date; "last day" alone
 * does not (a last day of a holiday, of a lease, of a trip). */
const ANCHORS = new RegExp("(?:last\\s+working\\s+day|" +
  "last\\s+day\\s+of\\s+work|last\\s+day\\s+at\\s+work|" +
  "final\\s+working\\s+day|اخر\\s+يوم\\s+عمل|" +
  "اخر\\s+يوم\\s+دوام)", "g");

const MONTHS: Record<string, number> = { january: 1, jan: 1, february: 2,
  feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5, june: 6, jun: 6,
  july: 7, jul: 7, august: 8, aug: 8, september: 9, sep: 9, sept: 9,
  october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
  يناير: 1, فبراير: 2, مارس: 3, ابريل: 4, مايو: 5, يونيو: 6, يوليو: 7,
  اغسطس: 8, سبتمبر: 9, اكتوبر: 10, نوفمبر: 11, ديسمبر: 12 };

const DATE = new RegExp(
  "(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?" +
  `(${Object.keys(MONTHS).sort((a, b) => b.length - a.length)
    .join("|")})[a-z]*\\.?,?\\s+(\\d{4})`);

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function iso(y: number, m: number, d: number): string | null {
  if (m < 1 || m > 12 || d < 1 || y < 1900 || y > 2200) return null;
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  if (d > DAYS[m - 1]! + (m === 2 && leap ? 1 : 0)) return null;
  const p = (n: number, w: number) => String(n).padStart(w, "0");
  return `${p(y, 4)}-${p(m, 2)}-${p(d, 2)}`;
}

/** The first plainly written date after a last-working-day phrase. */
export function statedLastDay(norm: string): string | null {
  for (const a of norm.matchAll(ANCHORS)) {
    const from = a.index! + a[0].length;
    const m = DATE.exec(norm.slice(from, from + 60));
    if (m === null) continue;
    const d = m[1] !== undefined ? iso(+m[1], +m[2]!, +m[3]!)
      : iso(+m[6]!, MONTHS[m[5]!] ?? 0, +m[4]!);
    if (d !== null) return d;
  }
  return null;
}

export function classifyResignation(mail: MailText): ResignationReading {
  const subject = normalise(mail.subject);
  const text = normalise(unquoted(mail.text));
  if (FORWARDED.some((r) => r.test(subject) || r.test(text))) return NO;
  const matched: string[] = [];
  for (const r of PHRASES) {
    for (const src of [subject, text]) {
      const m = r.exec(src);
      if (m !== null && !matched.includes(m[0])) matched.push(m[0]);
    }
  }
  for (const r of NOTICE_PHRASES) {
    for (const src of [subject, text]) {
      const m = r.exec(src);
      if (m === null || matched.includes(m[0])) continue;
      const around = src.slice(Math.max(0, m.index - NEAR),
        m.index + m[0].length + NEAR);
      if (/resign/.test(around)) matched.push(m[0]);
    }
  }
  if (matched.length === 0) return NO;
  return { isResignation: true, matchedPhrases: matched.slice(0, 5),
    lastWorkingDay: statedLastDay(`${subject}\n${text}`) };
}
