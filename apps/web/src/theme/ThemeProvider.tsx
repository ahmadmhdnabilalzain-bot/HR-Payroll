import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import {
  loadPrefs,
  savePrefs,
  type ThemeName,
  type ThemePref,
} from "../lib/prefs";
import { safeTransition } from "../ui/viewTransition";

export type { ThemeName, ThemePref };
/** The colour scheme a theme belongs to: Sunlit is light, OLED dark. */
type Resolved = "light" | "dark";

interface Theme {
  pref: ThemePref;
  /** The theme on <html data-theme>: one of the four. */
  theme: ThemeName;
  /** Its scheme: light or dark (what a two-way toggle reads). */
  resolved: Resolved;
  setPref(p: ThemePref): void;
}

/** The scheme of a theme, for code that only needs light or dark. */
export const schemeOf = (t: ThemeName): Resolved =>
  t === "dark" || t === "oled" ? "dark" : "light";

const ThemeContext = createContext<Theme | null>(null);
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * The theme switch crossfades the whole page (200 ms, view
 * transitions) where the browser supports it and motion is allowed;
 * otherwise it switches at once.
 */
function crossfade(update: () => void): void {
  const reduce = typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Capped, skipped on WebKit, and never left hanging (ui/viewTransition).
  if (reduce) update();
  else safeTransition(update);
}

/**
 * Light on wide screens (the demo is shown on projectors, which wash
 * out dark pages); the system's choice on phones.
 */
function defaultPref(): ThemePref {
  const phone = typeof matchMedia === "function" &&
    matchMedia("(max-width: 760px)").matches;
  return phone ? "system" : "light";
}

function systemDark(): boolean {
  return typeof matchMedia === "function" && matchMedia(DARK_QUERY).matches;
}

/** Follows the system until the person picks; sets `<html data-theme>`. */
export function ThemeProvider(p: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(() =>
    loadPrefs().theme ?? defaultPref());
  const [dark, setDark] = useState(systemDark);
  useEffect(() => {
    if (typeof matchMedia !== "function") return undefined;
    const mq = matchMedia(DARK_QUERY);
    const on = (): void => setDark(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const theme: ThemeName = pref === "system" ? (dark ? "dark" : "light")
    : pref;
  useEffect(() => {
    document.documentElement.dataset["theme"] = theme;
  }, [theme]);
  const value = useMemo<Theme>(() => ({
    pref, theme, resolved: schemeOf(theme),
    setPref: (next) => {
      savePrefs({ ...loadPrefs(), theme: next });
      crossfade(() => {
        const r: ThemeName = next === "system"
          ? (systemDark() ? "dark" : "light") : next;
        document.documentElement.dataset["theme"] = r;
        flushSync(() => setPrefState(next));
      });
    },
  }), [pref, theme]);
  return (
    <ThemeContext.Provider value={value}>{p.children}</ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  const v = useContext(ThemeContext);
  if (v === null) throw new Error("useTheme outside ThemeProvider");
  return v;
}
