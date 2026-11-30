import type { Lang } from "../i18n/types";

/** The four themes (<html data-theme>); "light" and "dark" are shown as
 * Paper and Ink. "system" follows the device between those two. */
export type ThemeName = "light" | "dark" | "sunlit" | "oled";
export const THEME_NAMES: readonly ThemeName[] =
  ["light", "dark", "sunlit", "oled"];
export type ThemePref = ThemeName | "system";

/** The prefs in localStorage: language and theme (the only other key
 * is the opening's "seen" mark, welcome/route.ts). */
export interface Prefs {
  lang: Lang | null;
  theme: ThemePref | null;
}

const KEY = "prefs";
const EMPTY: Prefs = { lang: null, theme: null };

const isLang = (v: unknown): v is Lang => v === "en" || v === "ar";
const isTheme = (v: unknown): v is ThemePref =>
  v === "system" || (typeof v === "string" &&
    (THEME_NAMES as readonly string[]).includes(v));

/** Storage can be blocked or hold junk: both give empty prefs. */
export function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return EMPTY;
    const v = JSON.parse(raw) as Record<string, unknown>;
    return {
      lang: isLang(v["lang"]) ? v["lang"] : null,
      theme: isTheme(v["theme"]) ? v["theme"] : null,
    };
  } catch {
    return EMPTY;
  }
}

export function savePrefs(p: Prefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // Blocked storage: the choice lasts until reload, nothing breaks.
  }
}
