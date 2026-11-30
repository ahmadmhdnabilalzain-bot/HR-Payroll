import { useLocale } from "../i18n/LocaleProvider";
import s from "./NotPayroll.module.css";

// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
const WORDS = { en: "Not a payroll", ar: "ليست مسيّر رواتب" } as const;

/**
 * The "Not a payroll" label (LEDGER 24bf): commission is recorded as
 * owed and paid as an Other payment on its own chain, never through the
 * month's pay run, so every commission screen says so.
 */
export function NotPayroll() {
  const { lang } = useLocale();
  return <span className={s.label} data-testid="not-payroll">
    {WORDS[lang]}</span>;
}
