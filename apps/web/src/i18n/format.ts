import { formatAed, LTR_ISOLATE, type Fils } from "@payroll/engine";
import { DUBAI } from "../lib/today";
import type { Lang } from "./types";

/** Gregorian calendar, Western digits, in both languages. */
const LOCALE: Record<Lang, string> = {
  en: "en-AE-u-ca-gregory-nu-latn",
  ar: "ar-AE-u-ca-gregory-nu-latn",
};

const DTF = new Map<string, Intl.DateTimeFormat>();

/**
 * `new Intl.DateTimeFormat`, built once per locale and options: the
 * constructor costs about a millisecond (more on a slow phone), and a
 * page of dates builds the same few hundreds of times.
 */
export function dtf(locale: string, o: Intl.DateTimeFormatOptions):
  Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(o)}`;
  let f = DTF.get(key);
  if (f === undefined) {
    f = new Intl.DateTimeFormat(locale, o);
    DTF.set(key, f);
  }
  return f;
}

/** The typographic minus (U+2212): every negative amount on screen. */
export const MINUS = "\u2212";

/**
 * "AED 38,333.33", "−AED 1,180.64"; in Arabic wrapped in left-to-right
 * isolates. The one money formatter: <Money/> and every table read
 * it; `plus` adds "+" to a rise. CSV files keep a plain hyphen
 * (lib/csv, filsDecimal).
 */
export function formatMoney(f: Fils, lang: Lang,
  opts?: { plus?: boolean }): string {
  const [open, close] = LTR_ISOLATE[lang];
  const m = moneyParts(f, opts?.plus === true);
  return `${open}${m.sign}${m.currency} ${m.whole}.${m.frac}${close}`;
}

/** The same with a plus sign on a rise: "+AED 5.00", "−AED 5.00". */
export function formatSignedMoney(f: Fils, lang: Lang): string {
  return formatMoney(f, lang, { plus: true });
}

export interface MoneyParts {
  sign: "" | "+" | typeof MINUS;
  currency: "AED";
  /** Grouped whole dirhams, "612,430". */
  whole: string;
  /** Two-digit fils, "50". */
  frac: string;
}

/**
 * The same amount as formatMoney, split so the fils can be set
 * smaller. Built from formatAed's own output, so there is still one
 * formatter; the sign is MINUS, or "+" on a rise when asked.
 */
export function moneyParts(f: Fils, plus = false): MoneyParts {
  const text = formatAed(f);
  const sign = text.startsWith("-") ? MINUS : plus && f > 0n ? "+" : "";
  const [whole = "0", frac = "00"] = text.replace(/^-?AED /, "")
    .split(".");
  return { sign, currency: "AED", whole, frac };
}

function civil(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1));
}

/** A civil date (`YYYY-MM-DD`) as "26 November 2026"; no zone shift. */
export function formatDate(iso: string, lang: Lang): string {
  return dtf(LOCALE[lang], {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(civil(iso));
}

/** "26 Nov": day and short month, for dense rows. */
export function formatDayMonth(iso: string, lang: Lang): string {
  return dtf(LOCALE[lang], {
    timeZone: "UTC", day: "numeric", month: "short",
  }).format(civil(iso));
}

/** "Monday 23 November": the weekday too, for the page date. */
export function formatLongDay(iso: string, lang: Lang): string {
  return dtf(LOCALE[lang], {
    timeZone: "UTC", weekday: "long", day: "numeric", month: "long",
  }).format(civil(iso));
}

/** The month's name alone, "October", for running text. */
export function formatMonthName(ym: string, lang: Lang): string {
  return dtf(LOCALE[lang], {
    timeZone: "UTC", month: "long",
  }).format(civil(`${ym}-01`));
}

/** A pay month (`YYYY-MM`) as "November 2026". */
export function formatMonth(ym: string, lang: Lang): string {
  return dtf(LOCALE[lang], {
    timeZone: "UTC", month: "long", year: "numeric",
  }).format(civil(`${ym}-01`));
}

/** A timestamp's clock time in Dubai, `HH:MM`, 24-hour. */
export function formatTime(isoTimestamp: string, lang: Lang): string {
  return dtf(LOCALE[lang], {
    timeZone: DUBAI,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(isoTimestamp));
}

export function formatNumber(n: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALE[lang]).format(n);
}

/**
 * A count read at a glance: 1.2K, 48.5K, 2.1M (the reading language's
 * own words for thousand and million). Under a thousand it is the plain
 * number. For audience counts (visits, followers, reach); an exact
 * figure belongs in an export.
 */
export function formatCount(n: number, lang: Lang): string {
  return new Intl.NumberFormat(LOCALE[lang], { notation: "compact",
    maximumFractionDigits: 1 }).format(n);
}

/** "Priya Nair and Juma Al Zaabi", in the reading language. */
export function formatList(items: string[], lang: Lang): string {
  return new Intl.ListFormat(LOCALE[lang], { type: "conjunction" })
    .format(items);
}

export function dirOf(lang: Lang): "ltr" | "rtl" {
  return lang === "ar" ? "rtl" : "ltr";
}
