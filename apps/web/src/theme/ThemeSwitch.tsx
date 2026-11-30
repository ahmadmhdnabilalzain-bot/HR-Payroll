import { Segmented } from "../ui/Button";
import { useLocale } from "../i18n/LocaleProvider";
import type { MessageKey } from "../i18n/t";
import { THEME_NAMES, type ThemeName } from "../lib/prefs";
import { useTheme } from "./ThemeProvider";

const LABEL: Record<ThemeName, MessageKey> = {
  light: "kit.themePaper",
  dark: "kit.themeInk",
  sunlit: "kit.themeSunlit",
  oled: "kit.themeOled",
};

/**
 * The theme control: Paper, Ink, Sunlit, OLED as one segmented choice.
 * This is the only theme control; the shell places it (top bar, role
 * menu, phone menu). Picking one is remembered; until then the device
 * decides between Paper and Ink.
 */
export function ThemeSwitch(p: { className?: string }) {
  const { t } = useLocale();
  const { theme, setPref } = useTheme();
  return (
    <Segmented label={t("kit.themeLabel")} value={theme}
      {...(p.className === undefined ? {} : { className: p.className })}
      options={THEME_NAMES.map((n) => ({ value: n, label: t(LABEL[n]) }))}
      onChange={(n) => setPref(n)} />
  );
}
