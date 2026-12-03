import { ar } from "./ar";
import { en, type Dict } from "./en";

export type Locale = "en" | "ar";
const FSI = "\u2068";
const PDI = "\u2069";
const LATIN_RUN =
  /[A-Za-z0-9](?:[A-Za-z0-9@.,:%_/\-]| (?=[A-Za-z0-9]))*[A-Za-z0-9%]|[A-Za-z0-9]/g;

/**
 * Wrap every Latin-script or numeric run in a right-to-left string in
 * Unicode isolates (the plain-text form of <bdi>), so a name such as
 * MubinFlow, an amount or an e-mail address cannot reorder the sentence
 * around it.
 */
/** The text without bidi isolates, for titles, meta tags and data. */
export function bare(text: string): string {
  return text.replace(/[\u2066-\u2069]/g, "");
}

export function isolate(text: string): string {
  return text
    .replace(LATIN_RUN, (run) => `${FSI}${run}${PDI}`)
    .replace(/\{\u2068(\w+)\u2069\}/g, "{$1}"); // keep {n} placeholders whole
}

/** Keys whose values are codes or addresses, not text to display. */
const NOT_TEXT = new Set(["lang", "dir", "home", "otherHref", "otherLang"]);

function isolateAll<T>(value: T, key = ""): T {
  if (typeof value === "string") {
    return (NOT_TEXT.has(key) ? value : isolate(value)) as T;
  }
  if (Array.isArray(value)) return value.map((v) => isolateAll(v)) as T;
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, isolateAll(v, k)]),
    ) as T;
  }
  return value;
}

export const dictionaries: Record<Locale, Dict> = { en, ar: isolateAll(ar) };
export const dict = (locale: Locale): Dict => dictionaries[locale];
export type { Dict };

export const fill = (text: string, n: number): string =>
  text.replace("{n}", String(n));
