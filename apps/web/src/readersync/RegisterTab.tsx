import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Timeline, type TimelineItem } from "../ui/kit";
import { IdCard } from "../ui/kit/icons";
import type { RecordTab } from "../ui/templates";
import { readerPunchesOf } from "./model";
import { atText, dirWord } from "./words";
import s from "./readersync.module.css";

/**
 * The register's tab for one person: punches the Demo reader booked,
 * each with "from reader" as its source, on the kit's dated rail. Each
 * entry only informs (no link), so it is marked informational. No tab
 * while there is none, so the default story's register is unchanged.
 */
export function useReaderPunchTabs(employeeId: string): RecordTab[] {
  const { t } = useLocale();
  const { state } = useDemo();
  const list = readerPunchesOf(state, employeeId);
  if (list.length === 0) return [];
  return [{ id: "readers", label: t("readersync.tabPunches",
    { n: list.length }), render: () => (
    <div className={s.block} data-testid="rs-register">
      <p className={s.muted}>{t("readersync.tabNote")}</p>
      <Timeline dense label={t("readersync.fromReader")}
        items={list.map((p): TimelineItem => ({
          id: p.id,
          date: atText(p.at, t),
          title: dirWord(p.direction, t),
          meta: p.deviceCode,
          body: t("readersync.fromReader"),
          icon: IdCard,
          informational: true,
        }))} />
    </div>) }];
}
