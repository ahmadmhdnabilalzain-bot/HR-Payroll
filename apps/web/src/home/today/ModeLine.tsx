import { useLocale } from "../../i18n/LocaleProvider";
import type { HomeMode } from "./mode";
import s from "./List.module.css";

/**
 * The quiet word that names an event mode, with why the board below
 * is in the order it is. Nothing at all in the normal mode.
 */
export function ModeLine(p: { mode: HomeMode }) {
  const { t } = useLocale();
  if (p.mode === "normal") return null;
  const pay = p.mode === "payday";
  return (
    <p className={s.mode} data-mode={p.mode} data-static="">
      <span className={s.modeWord}>
        {t(pay ? "home.modePayday" : "home.modeAudit")}</span>
      <span>{t(pay ? "home.modePaydayWhy" : "home.modeAuditWhy")}</span>
    </p>
  );
}
