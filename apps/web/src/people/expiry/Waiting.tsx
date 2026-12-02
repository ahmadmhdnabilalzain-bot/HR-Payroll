import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import {
  FilterList,
  PageFoot,
  PageHead,
  type StatusTone,
} from "../../ui/templates";
import { dayText } from "../words";
import s from "./expiry.module.css";
import {
  hrHandling,
  itemHref,
  waitingCounts,
  waitingOnHr,
} from "./model";
import { StatusChip } from "../../ui/kit";
import { chipTone } from "./tone";

const TONE: Record<string, StatusTone> = { overdue: "stop",
  "due-today": "warn", "on-time": "neutral" };

/**
 * SEAM (bb3): the grade chip beside a name lands with the shared grade
 * component; until then the name stands alone.
 */
const GradeChip = (_p: { employeeId: string }) => null;

/**
 * Waiting on HR (`#/people/papers/waiting`): staff requests, profile
 * changes, help desk cases and letter requests in one list, overdue
 * first. Things that need action, not decisions.
 */
export function Waiting() {
  const { data, state } = useDemo();
  const { lang, t } = useLocale();
  if (state.role === "gm") {
    return (
      <div className={s.frame}>
        <PageHead title={t("swPeopleRest.waitTitle")}
          lede={t("swPeopleRest.waitGmLede")} />
        <p className={s.line}>{t("swPeopleRest.expHrHandling")}{" "}
          <strong>{hrHandling(data, state)}</strong></p>
        <PageFoot />
      </div>
    );
  }
  const rows = waitingOnHr(data, state);
  const n = waitingCounts(data, state);
  const name = (id: string) => data.employee(id).name[lang];
  return (
    <FilterList title={t("swPeopleRest.waitTitle")}
      lede={t("swPeopleRest.waitLede")}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${name(r.employeeId)} ${r.title}`}
      searchPlaceholder={t("swPeopleRest.waitSearch")}
      meta={<ul className={s.counts} aria-label={t(
        "swPeopleRest.expCountsAria")}>
        <li>{t("swPeopleRest.waitWaiting")} <strong>{n.total}</strong></li>
        <li>{t("swPeopleRest.govOverdue")} <strong>{n.overdue}</strong></li>
        <li>{t("swPeopleRest.govDueToday")} <strong>{n.dueToday}</strong></li>
      </ul>}
      segments={[
        { id: "all", label: t("swPeopleRest.govAll"), match: () => true },
        { id: "late", label: t("swPeopleRest.govOverdue"),
          match: (r) => r.sla === "overdue" },
        { id: "req", label: t("swPeopleRest.waitStaffRequests"), match: (r) =>
          r.type === "staff-request" },
        { id: "chg", label: t("swPeopleRest.waitProfileChanges"), match: (r) =>
          r.type === "profile-change" },
        { id: "help", label: t("swPeopleRest.waitHelpDesk"), match: (r) =>
          r.type === "help-desk" },
        { id: "let", label: t("swPeopleRest.waitLetters"), match: (r) =>
          r.type === "letter-request" },
      ]}
      rowHref={(r) => itemHref("request", r.id, data, state)}
      avatar={(r) => ({ id: r.employeeId, name: name(r.employeeId) })}
      columns={[
        { key: "who", label: t("swPeopleRest.waitColPerson"), render: (r) => (
          <span>{name(r.employeeId)}<GradeChip employeeId={r.employeeId} />
            <span className={s.meta}>{" "}· {r.title}</span></span>) },
        { key: "type", label: t("swPeopleRest.waitColType"),
          render: (r) => r.display.type },
        { key: "age", label: t("swPeopleRest.waitWaiting"), render: (r) => (
          <span>{r.display.age}<span className={s.meta}>{" "}{t(
            "swPeopleRest.waitSince",
            { date: dayText(r.raisedOn, lang) })}</span></span>) },
        { key: "sla", label: t("swPeopleRest.waitAnswerBy"), render: (r) => (
          <StatusChip tone={chipTone(TONE[r.sla] ?? "neutral")}>
            {r.display.sla}</StatusChip>) },
      ]}
      empty={t("swPeopleRest.waitEmpty")} />
  );
}
