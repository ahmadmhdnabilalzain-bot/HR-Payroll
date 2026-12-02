import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import { hhmmOf } from "../demo/clock-state";
import { FlagsFor } from "../hrflags/RedFlag";
import { Card, SectionHeader } from "../ui/kit";
import { itemIdOf, unexplainedToday } from "./detect";
import { Resolve } from "./Resolve";
import s from "./absence.module.css";

/**
 * Unexplained absence today (24bb), for HR and the General manager
 * (who read it). Each row opens the item page; HR can act in place.
 * It lists nobody before the cut-off, so a fresh demo shows the
 * empty line only. Also placed on the attendance page.
 */
export function UnexplainedPanel(p: { compact?: boolean }) {
  const { t } = useLocale();
  const { data, state } = useDemo();
  if (state.role !== "hr" && state.role !== "gm") return null;
  const rows = unexplainedToday(data, state);
  const cutoff = state.absenceSettings.cutoff;
  return (
    <Card as="section" labelledBy="unx-title" pad="md" container>
      <SectionHeader id="unx-title"
        title={`${t("absence.unexplainedTitle")} (${rows.length})`} />
      <p className={s.lede}>{t("absence.unexplainedLede", { cutoff })}</p>
      {rows.length === 0 ? (
        <p className={s.quiet}>{t("absence.unexplainedNone", { cutoff })}
        </p>
      ) : (
        <ul className={s.list}>
          {rows.map((u) => (
            <li key={u.key} className={s.item}>
              <a className={`${s.who} ${s.link}`}
                href={itemHref("absence", itemIdOf(u))}>
                {data.people.person(u.employeeId)?.name.en}</a>
              <FlagsFor employeeId={u.employeeId} />
              <span className={s.quiet}>
                {u.shiftStart === null ? "" : t("absence.shiftFrom",
                  { time: hhmmOf(u.shiftStart) })}
                {u.keptOpen ? ` ${t("absence.keptWord")}` : ""}</span>
              {p.compact !== true && (
                <Resolve employeeId={u.employeeId} date={u.date} />)}
              {p.compact === true && (
                <a href={hrefOf("absence")}>{t("absence.open")}</a>)}
            </li>))}
        </ul>)}
    </Card>
  );
}
