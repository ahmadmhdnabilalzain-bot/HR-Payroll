/**
 * Due-date phrases for the Meeting assistant (rule "due-date"). Pure:
 * everything is worked from the ISO day passed in, never a clock.
 */
export interface DateHit {
  iso: string;
  /** Where the phrase (with its 'by'/'due' word) sits in the text. */
  start: number;
  end: number;
}

const L = "[\\p{L}\\p{N}]";
const MON = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|"
  + "jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|"
  + "nov(?:ember)?|dec(?:ember)?";
const WD_EN = "sunday|monday|tuesday|wednesday|thursday|friday|saturday";
const WD_AR = "الأحد|الاحد|الاثنين|الإثنين|الثلاثاء|الأربعاء|الاربعاء|"
  + "الخميس|الجمعة|السبت";
const AR_DAYS: Record<string, number> = { "الأحد": 0, "الاحد": 0,
  "الاثنين": 1, "الإثنين": 1, "الثلاثاء": 2, "الأربعاء": 3,
  "الاربعاء": 3, "الخميس": 4, "الجمعة": 5, "السبت": 6 };
const EN_DAYS = WD_EN.split("|");

const RE = new RegExp(
  `(?<!${L})(?:by|before|due|on|بحلول|قبل|في|يوم)(?!${L})\\s*:?\\s*`
  + "(?:(?<iso>\\d{4}-\\d{2}-\\d{2})"
  + `|(?<d>\\d{1,2})(?:st|nd|rd|th)?\\s+(?<m>${MON})(?:\\s+(?<y>\\d{4}))?`
  + `|(?<m2>${MON})\\.?\\s+(?<d2>\\d{1,2})(?:st|nd|rd|th)?`
  + "|(?<rel>tomorrow|today|end\\s+of\\s+(?:the\\s+)?week|next\\s+week"
  + "|غد(?:ا\\u064b?)|اليوم)"
  + `|(?:next\\s+)?(?<wd>${WD_EN}|${WD_AR}))(?!${L})`, "giu");

const DAY_MS = 86_400_000;
const msOf = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);
const isoOf = (ms: number): string =>
  new Date(ms).toISOString().slice(0, 10);

export function addDays(iso: string, n: number): string {
  return isoOf(msOf(iso) + n * DAY_MS);
}
const dow = (iso: string): number => new Date(msOf(iso)).getUTCDay();

/** A real calendar day as ISO, or null (31 Nov is not one). */
function makeDay(y: number, m: number, d: number): string | null {
  const iso = isoOf(Date.UTC(y, m - 1, d));
  const ok = Number(iso.slice(0, 4)) === y && Number(iso.slice(5, 7)) === m
    && Number(iso.slice(8, 10)) === d;
  return ok ? iso : null;
}

const monthNo = (s: string): number => [
  "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct",
  "nov", "dec"].indexOf(s.slice(0, 3).toLowerCase()) + 1;

/** The next such weekday, strictly after today. */
const nextDay = (today: string, want: number): string =>
  addDays(today, ((want - dow(today) + 7) % 7) || 7);

function relative(rel: string, today: string): string {
  const r = rel.toLowerCase().replace(/\s+/g, " ");
  if (r === "today" || r === "اليوم") return today;
  if (r === "next week") return nextDay(today, 1);
  if (r.startsWith("end of")) return addDays(today, (5 - dow(today) + 7) % 7);
  return addDays(today, 1);
}

/** A day written without a year: this year, or next if already past. */
function noYear(year: number, m: number, d: number,
  today: string): string | null {
  const iso = makeDay(year, m, d);
  return iso !== null && iso < today ? makeDay(year + 1, m, d) : iso;
}

function resolve(g: Record<string, string | undefined>,
  today: string): string | null {
  const year = Number(today.slice(0, 4));
  if (g.iso) return makeDay(Number(g.iso.slice(0, 4)),
    Number(g.iso.slice(5, 7)), Number(g.iso.slice(8, 10)));
  if (g.m) return g.y ? makeDay(Number(g.y), monthNo(g.m), Number(g.d))
    : noYear(year, monthNo(g.m), Number(g.d), today);
  if (g.m2) return noYear(year, monthNo(g.m2), Number(g.d2), today);
  if (g.rel) return relative(g.rel, today);
  const w = g.wd!.toLowerCase();
  const n = w in AR_DAYS ? AR_DAYS[w]! : EN_DAYS.indexOf(w);
  return nextDay(today, n);
}

/** The first due-date phrase in the text, or null. */
export function findDue(text: string, today: string): DateHit | null {
  for (const m of text.matchAll(RE)) {
    const iso = resolve(m.groups ?? {}, today);
    if (iso) return { iso, start: m.index!, end: m.index! + m[0].length };
  }
  return null;
}
