import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { StatusChip, type KitTone } from "../ui/kit";
import { FilterList } from "../ui/templates";
import { noticeFor } from "./notice";
import s from "./resign.module.css";
import {
  chainFor,
  rowHref,
  startBlock,
  settleWhen,
  statusText,
  visibleRows,
  waitingFor,
  type Row,
} from "./model";

const TONE: Record<Row["progress"]["phase"], KitTone> = {
  waiting: "attention", accepted: "positive", declined: "critical",
  withdrawn: "neutral" };

/**
 * `#/resign`: the resignations the viewer may see. An employee sees
 * their own; a manager their team's; HR and the General manager all of
 * them. Anyone may start their own from here.
 */
export function ResignList() {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const me = personFor(data, state.role);
  const rows = visibleRows(data, state);
  const mine = new Set(waitingFor(rows, me).map((r) => r.id));
  const day = (iso: string): string => formatDate(iso, lang);
  const mayStart = startBlock(data, state, me) === null;
  const chain = chainFor(data, me);
  const nm = (id: string): string => data.people.person(id)?.name[lang]
    ?? id;
  const notice = noticeFor(data, me, data.people.asOf, t);
  const first = chain[0];
  const last = chain[chain.length - 1];
  return (
    <FilterList<Row> title={t("resign.listTitle")}
      lede={t("resign.listLede")} rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.name} ${r.jobText} ${r.reference}`}
      rowHref={rowHref}
      segments={[
        { id: "all", label: t("resign.segAll"), match: () => true },
        { id: "mine", label: t("resign.segMine"),
          match: (r) => mine.has(r.id) },
        { id: "record", label: t("resign.segRecord"),
          match: (r) => r.progress.phase === "accepted" }]}
      columns={[
        { key: "n", label: t("resign.colPerson"), render: (r) => r.name },
        { key: "l", label: t("resign.lastDay"),
          render: (r) => day(r.lastDay) },
        { key: "d", label: t("resign.colSent"),
          render: (r) => day(r.sentOn) },
        { key: "s", label: t("resign.colStatus"), end: true,
          render: (r) => (
            <>
              <StatusChip tone={TONE[r.progress.phase]}>
                {statusText(data, r, t)}</StatusChip>
              {r.progress.phase === "waiting" && (
                <span className={s.muted}>{settleWhen(r, t)}</span>)}
            </>) }]}
      empty={t("resign.empty")}
      emptyAction={first === undefined || last === undefined ? undefined : (
        <ul className={s.list}>
          <li>{chain.length === 1 ? t("resign.routeOne",
            { name: nm(last.personId) }) : t("resign.routeLine",
            { first: nm(first.personId), last: nm(last.personId) })}</li>
          {notice.ok && (
            <li>{t("resign.howNotice", { days: notice.noticeDays,
              day: day(notice.lastDay) })}</li>)}
          <li>{t("resign.howWithdraw")}</li>
        </ul>
      )}
      actions={mayStart ? (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("resign", "new")}>{t("resign.start")}</a>
      ) : undefined} />
  );
}
