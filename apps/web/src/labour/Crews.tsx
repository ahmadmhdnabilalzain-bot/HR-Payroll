import { useState } from "react";
import { hrefOf } from "../demo/route";
import { Basis, NotAvailable, Page, Pill, Strip } from "../desk/ui";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { itemHref } from "../item/href";
import b from "../ui/button.module.css";
import { Card, SectionHeader } from "../ui/kit";
import { DownloadDoc } from "../ui/DownloadDoc";
import { FilterList } from "../ui/templates";
import { useAct, useLabour } from "./act";
import { crewsDoc, crewDoc, LABOUR_BASIS } from "./docs";
import { crewsFor, mayMoveCrew, type Crew, type Member } from "./model";
import { daysWordT, papersEndedWord, paperWord } from "./words";
import s from "./labour.module.css";

/**
 * `#/labour/crews`: the company's site crews, one row each, with the
 * lead, the people and the papers ended or ending. HR and the General
 * manager see every crew; a line manager sees the crews their reports
 * are in. A crew opens as its own page, where a worker moves between
 * crews and renewals are booked.
 */
export function Crews() {
  const { t } = useLocale();
  const { src, viewer, today } = useLabour();
  const list = crewsFor(src, viewer);
  return (
    <FilterList<Crew> title={t("swRecon.crewsTitle")}
      lede={t("swRecon.crewsLede")}
      rows={list} rowKey={(x) => x.id}
      searchText={(x) => `${x.name} ${x.site}`}
      rowHref={(x) => hrefOf("labour", "crews", x.id)}
      summary={[{ label: t("swRecon.labCrews"), value: list.length },
        { label: t("swRecon.labPeople"), value: list.reduce((n, x) =>
          n + x.members.length, 0) },
        { label: t("swRecon.labPapersEndedLabel"), value: list.reduce((n, x) =>
          n + x.needing, 0) }]}
      columns={[
        { key: "crew", label: t("swRecon.labCrew"), render: (x) => (
          <span className={s.cell}>{x.name}<small>{x.site}</small>
          </span>) },
        { key: "lead", label: t("swRecon.labLead"), render: (x) =>
          x.members.find((m) => m.lead)?.name ?? t("swRecon.labNotShown") },
        { key: "people", label: t("swRecon.labPeople"), end: true,
          render: (x) =>
          x.members.length },
        { key: "due", label: t("swRecon.labPapers"), render: (x) =>
          x.needing === 0 ? t("swRecon.labNoneEnded")
            : papersEndedWord(x.needing, t) },
        { key: "book", label: t("swRecon.labRenewals"), render: (x) =>
          x.needing === 0 ? "" : x.toBook.length === 0
            ? t("swRecon.labAllBooked")
            : t("swRecon.labNotBooked", { n: x.toBook.length }) },
      ]}
      pdf={(shown) => crewsDoc(shown, today)}
      empty={t("swRecon.crewsEmpty")} />
  );
}

/** `#/labour/crews/<id>`: one crew, its people and its papers. */
export function CrewCard(p: { id: string }) {
  const { t } = useLocale();
  const { src, viewer, today } = useLabour();
  const act = useAct();
  const all = crewsFor(src, viewer);
  const x = all.find((y) => y.id === p.id);
  if (x === undefined) return <NotAvailable />;
  const day = (iso: string): string => formatDate(iso, "en");
  const others = all.filter((y) => y.id !== x.id);
  const mayMove = mayMoveCrew(viewer);
  const named = x.toBook.map((paper) => ({ ...paper, name:
    x.members.find((m) => m.personId === paper.personId)?.name ?? "" }));
  return (
    <Page id="crew" title={x.name}
      lede={`${x.site}. ${x.note}`}
      back={{ label: t("swRecon.crewsTitle"), href: hrefOf("labour", "crews") }}
      actions={<DownloadDoc filename={`crew-${x.id}`}
        doc={() => crewDoc(x, today)} />}>
      <Strip items={[[t("swRecon.labPeople"), x.members.length],
        [t("swRecon.labPapersEndedLabel"), x.needing],
        [t("swRecon.labNotYetBooked"), x.toBook.length]]} />
      <Card as="section" labelledBy="crew-people" pad="md">
        <SectionHeader level={2} id="crew-people"
          title={t("swRecon.labPeople")} />
        <div className={s.tableWrap}>
          <table className={s.table}
            aria-label={t("swRecon.labPeopleIn", { name: x.name })}>
            <thead><tr><th>{t("swRecon.labPerson")}</th>
              <th>{t("swRecon.labInCrew")}</th>
              <th>{t("swRecon.labTrade")}</th>
              <th>{t("swRecon.labPapers")}</th>
              {mayMove && <th>{t("swRecon.labMoveTo")}</th>}</tr></thead>
            <tbody>
              {x.members.map((m) => (
                <MemberRow key={m.personId} m={m} others={others}
                  mayMove={mayMove} from={x.id} />))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card as="section" labelledBy="crew-papers" pad="md">
        <SectionHeader level={2} id="crew-papers"
          title={t("swRecon.labPapers")} />
        <div className={s.tableWrap}>
          <table className={s.table}
            aria-label={t("swRecon.labPapersOf", { name: x.name })}>
            <thead><tr><th>{t("swRecon.labPerson")}</th>
              <th>{t("swRecon.labPaper")}</th>
              <th>{t("swRecon.labEndsOn")}</th>
              <th>{t("swRecon.labState")}</th></tr></thead>
            <tbody>
              {x.members.flatMap((m) => m.papers.map((paper) => (
                <tr key={paper.id}><td>{m.name}</td><td>{paper.kind}</td>
                  <td>{day(paper.expiresOn)}</td>
                  <td>{paper.state === "valid" ? paperWord(paper.state, t)
                    : t(paper.taskId === null ? "swRecon.labStateDays"
                      : "swRecon.labStateBooked", {
                      state: paperWord(paper.state, t),
                      days: daysWordT(paper.daysLeft, t) })}</td></tr>)))}
            </tbody>
          </table>
        </div>
        <div className={s.actions}>
          {named.length > 0 ? (
            <button type="button" className={`${b.btn} ${b.primary}`}
              onClick={() => act.book(named, t("swRecon.labBookedToast",
                { count: named.length }))}>
              {t("swRecon.labBookBtn", { count: named.length })}</button>
          ) : <Pill>{x.needing === 0 ? t("swRecon.labNoPaperEnded")
            : t("swRecon.labAllRenewals")}</Pill>}
          <a className={`${b.btn} ${b.quiet}`}
            href={itemHref("labour", `crew.${x.id}`)}>
            {t("swRecon.labOpenRecord")}</a>
        </div>
      </Card>
      <Basis>{LABOUR_BASIS}</Basis>
    </Page>
  );
}

function MemberRow(p: { m: Member; others: readonly Crew[];
  mayMove: boolean; from: string }) {
  const { t } = useLocale();
  const { m } = p;
  const act = useAct();
  const [to, setTo] = useState("");
  const due = m.papers.filter((x) => x.state !== "valid").length;
  return (
    <tr>
      <td><a href={hrefOf("people", m.personId)}>{m.name}</a>
        <br /><small>{m.role}</small></td>
      <td>{m.lead ? t("swRecon.labLead") : t("swRecon.labWorker")}</td>
      <td>{m.trade?.name ?? t("swRecon.labNoneEntered")}</td>
      <td>{due === 0 ? t("swRecon.labStateInDate")
        : papersEndedWord(due, t)}
      </td>
      {p.mayMove && (
        <td>
          {m.lead ? <small>{t("swRecon.labLeadStays")}</small> : (
            <span className={s.actions}>
              <label className={s.field}>
                <span className="visually-hidden">
                  {t("swRecon.labMoveNameTo", { name: m.name })}</span>
                <select className={s.select} value={to}
                  onChange={(e) => setTo(e.target.value)}>
                  <option value="">{t("swRecon.labChooseCrew")}</option>
                  {p.others.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>))}
                </select>
              </label>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={to === ""}
                onClick={() => {
                  act.log("crew-move", m.personId, { to, from: p.from },
                    t("swRecon.labMoved", { name: m.name, crew: p.others.find(
                      (c) => c.id === to)?.name ??
                      t("swRecon.labAnotherCrew") }));
                  setTo("");
                }}>{t("swRecon.labMove")}</button>
            </span>)}
        </td>)}
    </tr>
  );
}
