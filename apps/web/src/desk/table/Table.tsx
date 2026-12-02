import { useLocale } from "../../i18n/LocaleProvider";
import { useState } from "react";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { Avatar, Card, SectionHeader, StatTile } from "../../ui/kit";
import { Users } from "../../ui/kit/icons";
import { useDeskLite } from "../ctx";
import { Basis, Page, Pill } from "../ui";
import s from "../desk.module.css";
import k from "./Table.module.css";
import { COLUMNS, rowsOf, tableDoc } from "./doc";
import { buildTable, examplesOf } from "./model";

/**
 * `#/desk/table`: ask for a list of people in words and get a table.
 * The page shows the filters it used and the words it did not read, so
 * the table can be checked, then downloaded. It reads the staff list
 * only (no pay) and changes nothing.
 */
export function Table(_p: { rest: string[] }) {
  const { t } = useLocale();
  const c = useDeskLite();
  const [text, setText] = useState("");
  const built = buildTable(c, text);
  const rows = rowsOf(built, c.asOf);
  return (
    <Page id="table" title={t("swDesk.tableTitle")}
      state={built.understood ? { word: t("swW2F.tablePeopleN",
        { count: String(rows.length) }) } : text.trim() === ""
        ? { word: t("swW2F.tableReady") } : { word: t("swW2F.tableNoFilter"),
          tone: "warning" }}
      lede={t("swDesk.tableLede")}>
      <div className={k.stack}>
        <Card container>
          <form className={s.form} onSubmit={(e) => e.preventDefault()}>
            <label className={s.field}>{t("swDesk.tableField")}
              <input className={s.input} type="search" value={text}
                maxLength={160} onChange={(e) => setText(e.target.value)} />
            </label>
            <div className={s.actions}
              aria-label={t("swDesk.tableExamples")}>
              {examplesOf(c).map((x) => (
                <button key={x} type="button"
                  className={`${b.btn} ${b.quiet}`}
                  onClick={() => setText(x)}>{x}</button>))}
            </div>
          </form>
        </Card>
        {text.trim() !== "" && !built.understood && (
          <p className={s.warn} role="status">{t("swDesk.tableNoFilter",
            { example: "joined after 1 July 2026" })}</p>)}
        {built.understood && (
          <>
            <Card as="section" informational labelledBy="table-filters">
              <SectionHeader id="table-filters"
                title={t("swDesk.tableFilters")} />
              <ul className={s.names}>
                {built.filters.map((f) => <li key={f}><Pill>{f}</Pill></li>)}
              </ul>
              {built.unread.length > 0 && (
                <p className={s.meta}>{t("swDesk.tableUnread",
                  { words: built.unread.join(", ") })}</p>)}
            </Card>
            <div className={k.totals}>
              <StatTile flat icon={Users}
                label={t("swDesk.tableStatPeople")}
                value={built.people.length} />
            </div>
            <Card as="section" container labelledBy="table-people">
              <SectionHeader id="table-people"
                title={t("swDesk.tableLabel")} />
              {built.people.length === 0 ? (
                <p className={s.muted}>{t("swDesk.tableNobody")}</p>
              ) : (
                <div className={k.scroll}>
                  <table className={k.grid}
                    aria-label={t("swDesk.tableLabel")}>
                    <thead><tr>{COLUMNS.map((x) => <th key={x}>{x}</th>)}
                    </tr></thead>
                    <tbody>
                      {built.people.map((p, i) => (
                        <tr key={p.id}>
                          <td><span className={k.who}>
                            <Avatar id={p.id} name={p.name.en} size={24} />
                            <a href={hrefOf("people", p.id)}>{p.name.en}</a>
                          </span></td>
                          {rows[i]!.slice(1).map((v, j) => (
                            <td key={COLUMNS[j + 1]}>{v}</td>))}
                        </tr>))}
                    </tbody>
                  </table>
                </div>)}
              <div className={s.actions}>
                <DownloadDoc filename="staff-table"
                  doc={() => tableDoc(built, text, c.asOf)} />
              </div>
            </Card>
          </>)}
      </div>
      <Basis>{t("swDesk.tableBasis")}</Basis>
    </Page>
  );
}
