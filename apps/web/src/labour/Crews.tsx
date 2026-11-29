import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Basis, NotAvailable, Page, Pill, Strip } from "../desk/ui";
import { formatDate } from "../i18n/format";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { DownloadDoc } from "../ui/DownloadDoc";
import { FilterList } from "../ui/templates";
import { useAct, useLabour } from "./act";
import { crewsDoc, crewDoc, LABOUR_BASIS } from "./docs";
import { crewsFor, daysWord, PAPER_WORD, papersWord, type Crew, type Member }
  from "./model";
import s from "./labour.module.css";

/**
 * `#/labour/crews`: the company's site crews, one row each, with the
 * lead, the people and the papers ended or ending. HR and the General
 * manager see every crew; a line manager sees the crews their reports
 * are in. A crew opens as its own page, where a worker moves between
 * crews and renewals are booked.
 */
export function Crews() {
  const { src, viewer, today } = useLabour();
  const list = crewsFor(src, viewer);
  return (
    <FilterList<Crew> title="Site crews"
      lede={"The people on each site, with the papers the company holds " +
        "for them. The company enters its crews; this page reads the " +
        "end dates already on file."}
      rows={list} rowKey={(x) => x.id}
      searchText={(x) => `${x.name} ${x.site}`}
      rowHref={(x) => hrefOf("labour", "crews", x.id)}
      summary={[{ label: "Crews", value: list.length },
        { label: "People", value: list.reduce((n, x) =>
          n + x.members.length, 0) },
        { label: "Papers ended or ending", value: list.reduce((n, x) =>
          n + x.needing, 0) }]}
      columns={[
        { key: "crew", label: "Crew", render: (x) => (
          <span>{x.name}<small>{x.site}</small></span>) },
        { key: "lead", label: "Lead", render: (x) =>
          x.members.find((m) => m.lead)?.name ?? "Not shown" },
        { key: "people", label: "People", end: true, render: (x) =>
          x.members.length },
        { key: "due", label: "Papers", render: (x) => x.needing === 0
          ? "None ended or ending" : papersWord(x.needing) +
            " ended or ending" },
        { key: "book", label: "Renewals", render: (x) => x.needing === 0
          ? "" : x.toBook.length === 0 ? "All booked"
            : `${String(x.toBook.length)} not booked` },
      ]}
      pdf={(shown) => crewsDoc(shown, today)}
      empty="No crew has been entered yet." />
  );
}

/** `#/labour/crews/<id>`: one crew, its people and its papers. */
export function CrewCard(p: { id: string }) {
  const { src, viewer, today } = useLabour();
  const act = useAct();
  const all = crewsFor(src, viewer);
  const x = all.find((y) => y.id === p.id);
  if (x === undefined) return <NotAvailable />;
  const day = (iso: string): string => formatDate(iso, "en");
  const others = all.filter((y) => y.id !== x.id);
  const mayMove = viewer.role !== "manager";
  const named = x.toBook.map((paper) => ({ ...paper, name:
    x.members.find((m) => m.personId === paper.personId)?.name ?? "" }));
  return (
    <Page id="crew" title={x.name}
      lede={`${x.site}. ${x.note}`}
      back={{ label: "Site crews", href: hrefOf("labour", "crews") }}
      actions={<DownloadDoc filename={`crew-${x.id}`}
        doc={() => crewDoc(x, today)} />}>
      <Strip items={[["People", x.members.length],
        ["Papers ended or ending", x.needing],
        ["Not yet booked", x.toBook.length]]} />
      <section className={s.section} aria-labelledby="crew-people">
        <h2 className={s.h2} id="crew-people">People</h2>
        <div className={s.tableWrap}>
          <table className={s.table} aria-label={`People in ${x.name}`}>
            <thead><tr><th>Person</th><th>In the crew</th><th>Trade</th>
              <th>Papers</th>{mayMove && <th>Move to</th>}</tr></thead>
            <tbody>
              {x.members.map((m) => (
                <MemberRow key={m.personId} m={m} others={others}
                  mayMove={mayMove} from={x.id} />))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={s.section} aria-labelledby="crew-papers">
        <h2 className={s.h2} id="crew-papers">Papers</h2>
        <div className={s.tableWrap}>
          <table className={s.table} aria-label={`Papers of ${x.name}`}>
            <thead><tr><th>Person</th><th>Paper</th><th>Ends on</th>
              <th>State</th></tr></thead>
            <tbody>
              {x.members.flatMap((m) => m.papers.map((paper) => (
                <tr key={paper.id}><td>{m.name}</td><td>{paper.kind}</td>
                  <td>{day(paper.expiresOn)}</td>
                  <td>{PAPER_WORD[paper.state]}
                    {paper.state === "valid" ? "" : `: ${daysWord(
                      paper.daysLeft)}${paper.taskId === null ? ""
                      : ", renewal booked"}`}</td></tr>)))}
            </tbody>
          </table>
        </div>
        <div className={s.actions}>
          {named.length > 0 ? (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book(named, named.length === 1
                ? "Renewal booked as a task."
                : `${String(named.length)} renewals booked as tasks.`)}>
              Book {named.length === 1 ? "the renewal" : `${String(
                named.length)} renewals`}</button>
          ) : <Pill>{x.needing === 0 ? "No paper ended or ending"
            : "All renewals booked"}</Pill>}
          <a className={`${b.btn} ${b.quiet}`}
            href={itemHref("labour", `crew.${x.id}`)}>Open the record</a>
        </div>
      </section>
      <Basis>{LABOUR_BASIS}</Basis>
    </Page>
  );
}

function MemberRow(p: { m: Member; others: readonly Crew[];
  mayMove: boolean; from: string }) {
  const { m } = p;
  const act = useAct();
  const [to, setTo] = useState("");
  const due = m.papers.filter((x) => x.state !== "valid").length;
  return (
    <tr>
      <td><a href={hrefOf("people", m.personId)}>{m.name}</a>
        <br /><small>{m.role}</small></td>
      <td>{m.lead ? "Lead" : "Worker"}</td>
      <td>{m.trade?.name ?? "None entered"}</td>
      <td>{due === 0 ? "In date" : `${papersWord(due)} ended or ending`}
      </td>
      {p.mayMove && (
        <td>
          {m.lead ? <small>The lead stays with the crew</small> : (
            <span className={s.actions}>
              <label className={s.field}>
                <span className="visually-hidden">Move {m.name} to</span>
                <select className={s.select} value={to}
                  onChange={(e) => setTo(e.target.value)}>
                  <option value="">Choose a crew</option>
                  {p.others.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>))}
                </select>
              </label>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={to === ""}
                onClick={() => {
                  act.log("crew-move", m.personId, { to, from: p.from },
                    `${m.name} moved to ${p.others.find((c) =>
                      c.id === to)?.name ?? "another crew"}.`);
                  setTo("");
                }}>Move</button>
            </span>)}
        </td>)}
    </tr>
  );
}
