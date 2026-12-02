import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { loadPrefs, savePrefs } from "../lib/prefs";
import { dirOf } from "./format";
import { createT, type T } from "./t";
import type { Lang } from "./types";

export interface Locale {
  lang: Lang;
  dir: "ltr" | "rtl";
  t: T;
  setLang(l: Lang): void;
}

const LocaleContext = createContext<Locale | null>(null);

/**
 * Sets `<html lang dir>`; remembers the choice. index.html sets the
 * same two attributes from the saved choice before the first paint,
 * so a saved Arabic page never shows left to right first.
 */
export function LocaleProvider(p: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() =>
    loadPrefs().lang ?? "en");
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = dirOf(lang);
  }, [lang]);
  const value = useMemo<Locale>(() => ({
    lang,
    dir: dirOf(lang),
    t: createT(lang),
    setLang: (l) => {
      savePrefs({ ...loadPrefs(), lang: l });
      setLangState(l);
    },
  }), [lang]);
  return (
    <LocaleContext.Provider value={value}>{p.children}</LocaleContext.Provider>
  );
}

/**
 * English, for a tree drawn without a provider (a unit test that
 * renders one screen). The app always mounts the provider at its root.
 */
const FALLBACK: Locale = {
  lang: "en",
  dir: "ltr",
  t: createT("en"),
  setLang: () => undefined,
};

export function useLocale(): Locale {
  return useContext(LocaleContext) ?? FALLBACK;
}
