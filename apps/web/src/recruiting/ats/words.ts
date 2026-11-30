import { useLocale } from "../../i18n/LocaleProvider";
import { AR } from "./words-ar";
import { EN } from "./words-en";

/** The applicant tracking words in the page's language. */
export { AR, EN };

export type AtsKey = keyof typeof EN;
type Vars = Record<string, string | number>;
export type Say = (key: AtsKey, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

export function useSay(): Say {
  return sayIn(useLocale().lang);
}
