import { en, type EnCatalog } from "./en";
import { wordVars, wpsShown } from "../tenant/tenant";
import type { Lang } from "./types";

type Value = string | Readonly<Record<string, string>>;

/** "namespace.key" for every message of the English catalog. */
export type MessageKey = {
  [N in keyof EnCatalog]: `${N & string}.${keyof EnCatalog[N] & string}`;
}[keyof EnCatalog];

export type Vars = Record<string, string | number>;
export type T = (key: MessageKey, vars?: Vars) => string;

/** `{ ns: { key: v } }` to `{ "ns.key": v }`. */
export function flatten(catalog: object): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const [ns, keys] of Object.entries(catalog)) {
    for (const [k, v] of Object.entries(keys as Record<string, Value>)) {
      out[`${ns}.${k}`] = v;
    }
  }
  return out;
}

/** English is always here; it is the fallback for everything. */
const EN_FLAT: Record<string, Value> = flatten(en);

/**
 * The Arabic table is not in the first load: it arrives with one
 * chunk, on demand (`loadArabic`). Until it is in place, Arabic text
 * falls back to English, never to a bare key.
 */
let AR_FLAT: Record<string, Value> | null = null;
let arLoading: Promise<void> | null = null;

/** Whether the Arabic catalogue is in place. */
export function arabicReady(): boolean {
  return AR_FLAT !== null;
}

/**
 * Loads the Arabic catalogue once. Resolves when it is in place and
 * rejects when its chunk cannot be fetched (the next call tries again).
 */
export function loadArabic(): Promise<void> {
  arLoading ??= import("./ar").then(({ ar }) => {
    AR_FLAT = flatten(ar);
  }, (error: unknown) => {
    arLoading = null;
    throw error;
  });
  return arLoading;
}

/** Unknown placeholders stay visible, so a missing var is noticed. */
function fill(text: string, vars: Vars): string {
  return text.replace(/\{(\w+)\}/g, (all, name: string) => {
    const v = vars[name];
    return v === undefined ? all : String(v);
  });
}

function pick(value: Value, lang: Lang, vars: Vars): string {
  if (typeof value === "string") return value;
  const count = Number(vars["count"] ?? Number.NaN);
  const rule = new Intl.PluralRules(lang === "ar" ? "ar" : "en")
    .select(count);
  return value[rule] ?? value["other"] ?? "";
}

export function hasMessage(key: string): key is MessageKey {
  return Object.hasOwn(EN_FLAT, key);
}

export function createT(lang: Lang): T {
  return (key, vars = {}) => {
    const table = lang === "ar" && AR_FLAT !== null ? AR_FLAT : EN_FLAT;
    const value = table[key];
    if (value === undefined) return key;
    // The tenant words fill `{theEmployer}`-style placeholders; a
    // variable the caller passes wins.
    return fill(pick(value, lang, vars), { ...wordVars(lang), ...vars });
  };
}

/** The message for an API error code, else the generic message. */
export function errorText(e: { code: string }, t: T): string {
  // The salary-file settings error names the WPS route only for a
  // tenant on that route; for any other it says it in plain words.
  if (e.code === "COMPANY_WPS_SETTINGS_MISSING" && !wpsShown()) {
    return t("errors.COMPANY_SALARY_FILE_SETTINGS_MISSING");
  }
  const key = `errors.${e.code}`;
  return hasMessage(key) ? t(key) : t("errors.generic");
}
