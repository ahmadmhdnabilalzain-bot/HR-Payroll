import {
  createContext, useContext, useEffect, useMemo,
  type ReactNode,
} from "react";
import { I18nManager, Platform, View } from "react-native";
import type { Locale } from "../core/views";
import { createT, isRtl, type T } from "./t";

export interface LocaleValue { locale: Locale; rtl: boolean; t: T }

const Ctx = createContext<LocaleValue | null>(null);

/**
 * Applies the direction: I18nManager on native (the whole app flips
 * fully after a restart; the `direction` style flips this tree at once),
 * and `dir` on the document on web.
 */
function applyDirection(locale: Locale): void {
  const rtl = isRtl(locale);
  if (Platform.OS === "web") {
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.documentElement.lang = locale;
    return;
  }
  I18nManager.allowRTL(true);
  if (I18nManager.isRTL !== rtl) I18nManager.forceRTL(rtl);
}

export function LocaleProvider(p: { locale: Locale; children: ReactNode }) {
  const { locale } = p;
  useEffect(() => { applyDirection(locale); }, [locale]);
  const value = useMemo<LocaleValue>(
    () => ({ locale, rtl: isRtl(locale), t: createT(locale) }),
    [locale],
  );
  return (
    <Ctx.Provider value={value}>
      <View style={{ flex: 1, direction: value.rtl ? "rtl" : "ltr" }}>
        {p.children}
      </View>
    </Ctx.Provider>
  );
}

export function useLocale(): LocaleValue {
  const v = useContext(Ctx);
  if (v === null) throw new Error("useLocale outside LocaleProvider");
  return v;
}

/** The translate function for the current language. */
export function useT(): T {
  return useLocale().t;
}
