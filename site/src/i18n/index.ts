import { ar } from "./ar";
import { en, type Dict } from "./en";

export type Locale = "en" | "ar";
export const dictionaries: Record<Locale, Dict> = { en, ar };
export const dict = (locale: Locale): Dict => dictionaries[locale];
export type { Dict };

/** Prefixes of the engine's "not computed" lines the page quotes. */
export const NOT_COMPUTED_PICKS = [
  "ILOE unemployment insurance",
  "bonuses, commissions and benefits in kind",
  "Ramadan reduced hours",
  "WPS 85% paid test",
  "a mid-month salary change",
] as const;

export const fill = (text: string, n: number): string =>
  text.replace("{n}", String(n));
