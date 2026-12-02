import { hrefOf } from "../demo/route";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { FilterList, StatusPill, type StatusTone } from "../ui/templates";
import { useAct, useLabour } from "./act";
import { papersDoc } from "./docs";
import { crewsFor, type Paper, type PaperState } from "./model";
import { daysWordT, paperWord } from "./words";
import s from "./labour.module.css";

const TONE: Record<PaperState, StatusTone> = {
  expired: "stop", ending: "warn", valid: "ok",
};

interface Row {
  key: string;
  crewId: string;
  crew: string;
  personId: string;
  name: string;
  paper: Paper;
}

/**
 * `#/labour/papers`: the papers of the people in the crews, the ones
 * ended or ending first. The end dates are the ones the company already
 * holds (its expiry records); a renewal is booked as a task for HR, one
 * paper at a time or one crew at a time on the crew's page. Nothing is
 * checked with an authority.
 */
export function Papers() {
  const { t } = useLocale();
  const { src, viewer, today } = useLabour();
  const act = useAct();
  const order: Record<PaperState, number> = { expired: 0, ending: 1,
    valid: 2 };
  const rows: Row[] = crewsFor(src, viewer).flatMap((x) =>
    x.members.flatMap((m) => m.papers.map((paper): Row => ({
      key: `${x.id}-${paper.id}`, crewId: x.id, crew: x.name,
      personId: m.personId, name: m.name, paper }))))
    .sort((a, c) => order[a.paper.state] - order[c.paper.state] ||
      a.paper.expiresOn.localeCompare(c.paper.expiresOn));
  const is = (st: PaperState) => (r: Row): boolean =>
    r.paper.state === st;
  return (
    <FilterList<Row> title={t("swRecon.papersTitle")}
      lede={t("swRecon.papersLede")}
      rows={rows} rowKey={(r) => r.key}
      searchText={(r) => `${r.name} ${r.crew} ${r.paper.kind}`}
      rowHref={(r) => hrefOf("labour", "crews", r.crewId)}
      avatar={(r) => ({ id: r.personId, name: r.name })}
      segments={[
        { id: "all", label: t("swRecon.papersAll"), match: () => true },
        { id: "ended", label: paperWord("expired", t), match: is("expired") },
        { id: "ending", label: paperWord("ending", t), match: is("ending") },
        { id: "valid", label: paperWord("valid", t), match: is("valid") },
      ]}
      columns={[
        { key: "person", label: t("swRecon.labPerson"), render: (r) => (
          <span className={s.cell}>{r.name}<small>{r.crew}</small>
          </span>) },
        { key: "paper", label: t("swRecon.labPaper"),
          render: (r) => r.paper.kind },
        { key: "end", label: t("swRecon.labEndsOn"), render: (r) =>
          formatDate(r.paper.expiresOn, "en") },
        { key: "state", label: t("swRecon.labState"), render: (r) => (
          <span><StatusPill tone={TONE[r.paper.state]}>
            {paperWord(r.paper.state, t)}</StatusPill>{" "}
          <small>{daysWordT(r.paper.daysLeft, t)}</small></span>) },
        { key: "renew", label: t("swRecon.papersRenewal"), render: (r) =>
          r.paper.state === "valid" ? "" : r.paper.taskId !== null
            ? t("swRecon.papersBooked") : t("swRecon.papersNotBooked") },
      ]}
      rowActions={(r) => r.paper.state === "valid"
        || r.paper.taskId !== null ? null : (
        <button type="button" className={`${b.btn} ${b.secondary}`}
          onClick={() => act.book([{ ...r.paper, name: r.name }],
            t("swRecon.labBookedToast", { count: 1 }))}>
          {t("swRecon.labBookBtn", { count: 1 })}</button>)}
      pdf={(shown) => papersDoc(shown, today)}
      empty={t("swRecon.papersEmpty")} />
  );
}
