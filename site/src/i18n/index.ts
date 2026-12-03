import { ar } from "./ar";
import { en, type Dict } from "./en";

export type Locale = "en" | "ar";
export const dictionaries: Record<Locale, Dict> = { en, ar };
export const dict = (locale: Locale): Dict => dictionaries[locale];
export type { Dict };

export const fill = (text: string, n: number): string =>
  text.replace("{n}", String(n));
