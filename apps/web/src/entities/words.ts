import { useLocale } from "../i18n/LocaleProvider";
import { AR_A, EN_A } from "./words-a";
import { AR_B, EN_B } from "./words-b";
import { AR_C, EN_C } from "./words-c";
import { AR_D, EN_D } from "./words-d";
import { AR_E, EN_E } from "./words-e";

/**
 * Every word of the group screens, English and Arabic, here and not in
 * the shared catalogue. One file per area of work (a: overview, profile,
 * switch; b: rates, group pay, ledger; c: moves, recharges; d: messages
 * across entities); the key prefix says which. Decisions are "sign off",
 * "book" and "decline", never "approved". Nothing claims compliance, a
 * certification or that any authority accepts a file.
 */
export const EN: Record<string, string> = {
  "nav.all": "All entities", "nav.entity": "Entity",
  "off.title": "Group view is off",
  "off.text": "Group view shows the other companies of the group, in " +
    "their own currencies. It is off for this company.",
  "off.turnOn": "Open the Group view switch",
  "denied": "Your seat does not open the group screens.",
  ...EN_A, ...EN_B, ...EN_C, ...EN_D, ...EN_E,
};
export const AR: Record<string, string> = {
  "nav.all": "كل الكيانات", "nav.entity": "الكيان",
  "off.title": "عرض المجموعة متوقف",
  "off.text": "يعرض عرض المجموعة الشركات الأخرى في المجموعة بعملاتها. " +
    "وهو متوقف لهذه الشركة.",
  "off.turnOn": "افتح مفتاح عرض المجموعة",
  "denied": "مقعدك لا يفتح شاشات المجموعة.",
  ...AR_A, ...AR_B, ...AR_C, ...AR_D, ...AR_E,
};

type Vars = Record<string, string | number>;
export type Say = (key: string, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: "en" | "ar"): Say => (k, v = {}) =>
  fill((lang === "ar" ? AR : EN)[k] ?? k, v);

/** Say a why-not key; `key|a|b` carries the placeholders a and b. */
export function sayWhy(say: Say, why: string): string {
  const [key = "", a = "", b = ""] = why.split("|");
  return say(key, { a, b });
}

/** The module's words in the page's language. */
export function useWords(): Say {
  return sayIn(useLocale().lang);
}
