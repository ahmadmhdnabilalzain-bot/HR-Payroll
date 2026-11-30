import type { Locale } from "../core/views";
import { ar } from "./ar";
import { en, type MessageKey } from "./en";
import type { Msg } from "./types";

export type { MessageKey };
export type Params = Readonly<Record<string, string | number>>;
export type T = (key: MessageKey, params?: Params) => string;

const CATALOGUES: Readonly<Record<Locale, Readonly<Record<string, Msg>>>> =
  { en, ar };

export const isRtl = (locale: Locale): boolean => locale === "ar";

/** Unknown placeholders stay visible, so a missing param is noticed. */
export function fill(text: string, params: Params): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) => {
    const v = params[name];
    return v === undefined ? all : String(v);
  });
}

/**
 * Plural: English uses one/other; Arabic uses all six CLDR forms
 * (zero, one, two, few, many, other). The count is `params.count`
 * (or `params.days`).
 */
export function pick(msg: Msg, locale: Locale, params: Params): string {
  if (typeof msg === "string") return msg;
  const count = Number(params["count"] ?? params["days"]);
  if (Number.isNaN(count)) {
    throw new RangeError("plural message needs a numeric count or days");
  }
  const rule = new Intl.PluralRules(locale).select(count);
  return msg[rule] ?? msg.other;
}

export function createT(locale: Locale): T {
  const cat = CATALOGUES[locale];
  return (key, params = {}) => {
    const msg = cat[key];
    if (msg === undefined) throw new RangeError(`missing key: ${key}`);
    return fill(pick(msg, locale, params), params);
  };
}
