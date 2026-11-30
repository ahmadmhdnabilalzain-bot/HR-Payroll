import { useState } from "react";
import { hrefOf } from "../../demo/route";
import b from "../../ui/button.module.css";
import { DownloadDoc } from "../../ui/DownloadDoc";
import { useDeskLite } from "../ctx";
import { Basis, Page, Pill, Strip } from "../ui";
import s from "../desk.module.css";
import { COLUMNS, rowsOf, tableDoc } from "./doc";
import { buildTable, examplesOf } from "./model";

/**
 * `#/desk/table`: ask for a list of people in words and get a table.
 * The page shows the filters it used and the words it did not read, so
 * the table can be checked, then downloaded. It reads the staff list
 * only (no pay) and changes nothing.
 */
export function Table(_p: { rest: string[] }) {
  const c = useDeskLite();
  const [text, setText] = useState("");
  const built = buildTable(c, text);
  const rows = rowsOf(built, c.asOf);
  return (
    <Page id="table" title="Build a staff table"
      state={built.understood ? { word: `${String(rows.length)} ${rows.length
        === 1 ? "person" : "people"}` } : text.trim() === ""
        ? { word: "Ready" } : { word: "No filter found",
          tone: "warning" }}
      lede="Say which people you want, in a sentence. The page builds the
        table and shows the filters it used.">
      <form className={s.form} onSubmit={(e) => e.preventDefault()}>
        <label className={s.field}>Which people?
          <input className={s.input} type="search" value={text}
            maxLength={160} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className={s.actions} aria-label="Examples">
          {examplesOf(c).map((x) => (
            <button key={x} type="button" className={`${b.btn} ${b.quiet}`}
              onClick={() => setText(x)}>{x}</button>))}
        </div>
      </form>
      {text.trim() !== "" && !built.understood && (
        <p className={s.warn} role="status">I found no filter in those
          words. Name a department, a job word, a status such as
          probation, or a date such as "joined after 1 July 2026".</p>)}
      {built.understood && (
        <>
          <section className={s.section} aria-label="Filters used">
            <h2 className={s.h2}>Filters used</h2>
            <ul className={s.names}>
              {built.filters.map((f) => <li key={f}><Pill>{f}</Pill></li>)}
            </ul>
            {built.unread.length > 0 && (
              <p className={s.meta}>Not read: {built.unread.join(", ")}.
                </p>)}
          </section>
          <Strip items={[["People", built.people.length]]} />
          {built.people.length === 0 ? (
            <p className={s.muted}>Nobody matches those filters.</p>
          ) : (
            <div className={s.tableWrap}>
              <table className={s.table} aria-label="Staff table">
                <thead><tr>{COLUMNS.map((x) => <th key={x}>{x}</th>)}
                </tr></thead>
                <tbody>
                  {built.people.map((p, i) => (
                    <tr key={p.id}>
                      <td><a href={hrefOf("people", p.id)}>{p.name.en}</a>
                      </td>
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
        </>)}
      <Basis>Read from: the staff list (names, staff numbers,
        departments, roles, status, joining dates, who each person reports
        to). Every word that became a filter is shown above; a word that
        did not is listed as not read. No pay is read, and nothing you
        type is kept.</Basis>
    </Page>
  );
}
