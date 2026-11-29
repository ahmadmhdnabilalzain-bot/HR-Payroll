import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { FilterList, StatusPill, type StatusTone } from "../ui/templates";
import {
  rowHref,
  startBlock,
  statusText,
  visibleRows,
  waitingFor,
  type Row,
} from "./model";

const TONE: Record<Row["progress"]["phase"], StatusTone> = {
  waiting: "warn", accepted: "done", declined: "stop",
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
            <StatusPill tone={TONE[r.progress.phase]}>
              {statusText(data, r, t)}</StatusPill>) }]}
      empty={t("resign.empty")}
      actions={mayStart ? (
        <a className={`${b.btn} ${b.primary}`}
          href={hrefOf("resign", "new")}>{t("resign.start")}</a>
      ) : undefined} />
  );
}
