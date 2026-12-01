import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import type { RecordTab } from "../ui/templates";
import { readerPunchesOf } from "./model";
import { atText, dirWord } from "./words";
import s from "./readersync.module.css";

/**
 * The register's tab for one person: punches the Demo reader booked,
 * each with "from reader" as its source. No tab while there is none,
 * so the default story's register is unchanged.
 */
export function useReaderPunchTabs(employeeId: string): RecordTab[] {
  const { t } = useLocale();
  const { state } = useDemo();
  const list = readerPunchesOf(state, employeeId);
  if (list.length === 0) return [];
  return [{ id: "readers", label: t("readersync.tabPunches",
    { n: list.length }), render: () => (
    <div className={s.block}>
      <p className={s.muted}>{t("readersync.tabNote")}</p>
      <ul className={s.list} aria-label={t("readersync.fromReader")}
        data-testid="rs-register">
        {list.map((p) => (
          <li key={p.id} className={s.line}>
            <span>{atText(p.at, t)}</span>
            <span>{dirWord(p.direction, t)}</span>
            <span>{p.deviceCode}</span>
            <span>{t("readersync.fromReader")}</span>
          </li>))}
      </ul>
    </div>) }];
}
